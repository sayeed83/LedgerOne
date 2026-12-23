import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { Opportunity } from "../domain/entities/opportunity.entity";
import { LeadStatus } from "../domain/enums/lead-status.enum";
import { OpportunityLossReason } from "../domain/enums/opportunity-loss-reason.enum";
import {
  OPPORTUNITY_STAGE_PROBABILITY,
  OpportunityStage,
} from "../domain/enums/opportunity-stage.enum";
import {
  InvalidLeadStatusTransitionError,
  InvalidOpportunityStageTransitionError,
  LeadNotFoundError,
  OpportunityImmutableError,
  OpportunityNotFoundError,
  OpportunityValidationError,
} from "../domain/errors/crm.errors";
import { ICrmRepository } from "../domain/interfaces/crm-repository.interface";
import { ITransactionRunner } from "../domain/interfaces/transaction-runner.interface";
import { OPPORTUNITY_PERMISSIONS, requireOpportunityPermission } from "./opportunity-authorization";

const MONEY_SCALE = 4;
const PCT_SCALE = 2;
const UNSIGNED_DECIMAL = /^\d+(\.\d+)?$/;

export interface OpportunityServiceDeps {
  repository: ICrmRepository;
  transactionRunner: ITransactionRunner;
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
}

function scaled(value: string, scale: number): bigint {
  const [whole, fraction = ""] = value.split(".");
  return BigInt(`${whole}${fraction.padEnd(scale, "0").slice(0, scale)}`);
}

function divRoundHalfUp(numerator: bigint, denominator: bigint): bigint {
  const quotient = numerator / denominator;
  const remainder = numerator % denominator;
  return remainder * 2n >= denominator ? quotient + 1n : quotient;
}

function formatMoney(value: bigint): string {
  const str = value.toString().padStart(MONEY_SCALE + 1, "0");
  return `${str.slice(0, -MONEY_SCALE)}.${str.slice(-MONEY_SCALE)}`;
}

function normalizeOptional(value: string | null | undefined): string | null {
  if (value === undefined || value === null) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function assertPositiveAmount(estimatedValue: string): bigint {
  if (!UNSIGNED_DECIMAL.test(estimatedValue)) {
    throw new OpportunityValidationError(`estimatedValue '${estimatedValue}' must be a positive decimal amount (Ch.72.8).`);
  }
  const valueScaled = scaled(estimatedValue, MONEY_SCALE);
  if (valueScaled <= 0n) {
    throw new OpportunityValidationError("estimatedValue must be greater than zero (OPP-001, Ch.72.8).");
  }
  return valueScaled;
}

function assertNotPastDate(date: Date): void {
  const now = new Date();
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const targetUtc = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
  if (targetUtc < todayUtc) {
    throw new OpportunityValidationError("expectedCloseDate must be today or a future date at creation (Ch.72.8).");
  }
}

function computeWeightedValue(estimatedValueScaled: bigint, probabilityPercent: string): string {
  const pctScaled = scaled(probabilityPercent, PCT_SCALE);
  const weighted = divRoundHalfUp(estimatedValueScaled * pctScaled, 100n * 10n ** BigInt(PCT_SCALE));
  return formatMoney(weighted);
}

function isTerminalStage(stage: OpportunityStage): boolean {
  return stage === OpportunityStage.Won || stage === OpportunityStage.Lost;
}

export async function createOpportunity(
  input: {
    tenantId: bigint;
    userUuid: string;
    companyUuid: string;
    crmCustomerUuid?: string | null;
    title: string;
    currencyUuid: string;
    estimatedValue: string;
    expectedCloseDate: Date;
    ownerUserUuid?: string | null;
    notes?: string | null;
    createdBy?: bigint | null;
  },
  deps: OpportunityServiceDeps,
): Promise<Opportunity> {
  await requireOpportunityPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    OPPORTUNITY_PERMISSIONS.create,
  );

  const title = input.title.trim();
  if (!title) {
    throw new OpportunityValidationError("Opportunity title is required.");
  }
  const valueScaled = assertPositiveAmount(input.estimatedValue);
  assertNotPastDate(input.expectedCloseDate);

  const stage = OpportunityStage.Qualification;
  const probabilityPercent = OPPORTUNITY_STAGE_PROBABILITY[stage];
  const weightedValue = computeWeightedValue(valueScaled, probabilityPercent);

  return deps.repository.createOpportunity(input.tenantId, {
    companyUuid: input.companyUuid,
    crmCustomerUuid: normalizeOptional(input.crmCustomerUuid),
    title,
    currencyUuid: input.currencyUuid,
    stage,
    estimatedValue: formatMoney(valueScaled),
    probabilityPercent,
    weightedValue,
    expectedCloseDate: input.expectedCloseDate,
    ownerUserUuid: normalizeOptional(input.ownerUserUuid),
    notes: normalizeOptional(input.notes),
    createdBy: input.createdBy ?? null,
  });
}

/**
 * Atomic conversion from a `QUALIFIED` Lead into a new Opportunity (Ch.71 LED-002, Ch.72, ADR-033 §5).
 */
export async function createOpportunityFromLead(
  input: {
    tenantId: bigint;
    userUuid: string;
    leadUuid: string;
    title: string;
    currencyUuid: string;
    estimatedValue: string;
    expectedCloseDate: Date;
    ownerUserUuid?: string | null;
    notes?: string | null;
    createdBy?: bigint | null;
  },
  deps: OpportunityServiceDeps,
): Promise<Opportunity> {
  await requireOpportunityPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    OPPORTUNITY_PERMISSIONS.create,
  );

  const title = input.title.trim();
  if (!title) {
    throw new OpportunityValidationError("Opportunity title is required.");
  }
  const valueScaled = assertPositiveAmount(input.estimatedValue);
  assertNotPastDate(input.expectedCloseDate);

  const lead = await deps.repository.findLeadByUuid(input.tenantId, input.leadUuid);
  if (!lead) {
    throw new LeadNotFoundError(input.leadUuid);
  }
  if (lead.status !== LeadStatus.Qualified) {
    throw new InvalidLeadStatusTransitionError(lead.status, LeadStatus.Converted);
  }

  const stage = OpportunityStage.Qualification;
  const probabilityPercent = OPPORTUNITY_STAGE_PROBABILITY[stage];
  const weightedValue = computeWeightedValue(valueScaled, probabilityPercent);

  return deps.transactionRunner.run(async (tx) => {
    const opportunity = await deps.repository.createOpportunity(
      input.tenantId,
      {
        companyUuid: lead.companyUuid,
        leadId: lead.id,
        title,
        currencyUuid: input.currencyUuid,
        stage,
        estimatedValue: formatMoney(valueScaled),
        probabilityPercent,
        weightedValue,
        expectedCloseDate: input.expectedCloseDate,
        ownerUserUuid: normalizeOptional(input.ownerUserUuid) ?? lead.ownerUserUuid,
        notes: normalizeOptional(input.notes) ?? lead.notes,
        createdBy: input.createdBy ?? null,
      },
      tx,
    );
    await deps.repository.updateLead(
      input.tenantId,
      lead.uuid,
      {
        status: LeadStatus.Converted,
        convertedOpportunityUuid: opportunity.uuid,
        updatedBy: input.createdBy ?? null,
      },
      tx,
    );
    return opportunity;
  });
}

export async function getOpportunity(
  input: { tenantId: bigint; userUuid: string; opportunityUuid: string },
  deps: OpportunityServiceDeps,
): Promise<Opportunity> {
  await requireOpportunityPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    OPPORTUNITY_PERMISSIONS.view,
  );
  const opportunity = await deps.repository.findOpportunityByUuid(input.tenantId, input.opportunityUuid);
  if (!opportunity) {
    throw new OpportunityNotFoundError(input.opportunityUuid);
  }
  return opportunity;
}

export async function listOpportunitiesByCompany(
  input: { tenantId: bigint; userUuid: string; companyUuid: string; stage?: OpportunityStage },
  deps: OpportunityServiceDeps,
): Promise<Opportunity[]> {
  await requireOpportunityPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    OPPORTUNITY_PERMISSIONS.view,
  );
  return deps.repository.listOpportunitiesByCompany(input.tenantId, input.companyUuid, input.stage);
}

export async function updateOpportunity(
  input: {
    tenantId: bigint;
    userUuid: string;
    opportunityUuid: string;
    title?: string;
    crmCustomerUuid?: string | null;
    estimatedValue?: string;
    expectedCloseDate?: Date;
    ownerUserUuid?: string | null;
    notes?: string | null;
    updatedBy?: bigint | null;
  },
  deps: OpportunityServiceDeps,
): Promise<Opportunity> {
  await requireOpportunityPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    OPPORTUNITY_PERMISSIONS.edit,
  );

  const existing = await deps.repository.findOpportunityByUuid(input.tenantId, input.opportunityUuid);
  if (!existing) {
    throw new OpportunityNotFoundError(input.opportunityUuid);
  }
  if (isTerminalStage(existing.stage)) {
    throw new OpportunityImmutableError(existing.uuid, existing.stage);
  }

  const nextTitle = input.title !== undefined ? input.title.trim() : existing.title;
  if (!nextTitle) {
    throw new OpportunityValidationError("Opportunity title cannot be empty.");
  }

  const valueScaled =
    input.estimatedValue !== undefined
      ? assertPositiveAmount(input.estimatedValue)
      : scaled(existing.estimatedValue, MONEY_SCALE);

  return deps.repository.updateOpportunity(input.tenantId, existing.uuid, {
    title: nextTitle,
    crmCustomerUuid: input.crmCustomerUuid !== undefined ? normalizeOptional(input.crmCustomerUuid) : undefined,
    estimatedValue: formatMoney(valueScaled),
    weightedValue: computeWeightedValue(valueScaled, existing.probabilityPercent),
    expectedCloseDate: input.expectedCloseDate,
    ownerUserUuid: input.ownerUserUuid !== undefined ? normalizeOptional(input.ownerUserUuid) : undefined,
    notes: input.notes !== undefined ? normalizeOptional(input.notes) : undefined,
    updatedBy: input.updatedBy ?? null,
  });
}

/**
 * Advances or changes an open Opportunity's pipeline stage (Ch.72.12 allows skipping stages)
 * and updates default probability weighting + forecast weightedValue (OPP-002).
 */
export async function updateOpportunityStage(
  input: {
    tenantId: bigint;
    userUuid: string;
    opportunityUuid: string;
    stage: OpportunityStage;
    updatedBy?: bigint | null;
  },
  deps: OpportunityServiceDeps,
): Promise<Opportunity> {
  await requireOpportunityPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    OPPORTUNITY_PERMISSIONS.stage,
  );

  if (isTerminalStage(input.stage)) {
    throw new OpportunityValidationError("Use /win or /lose endpoints to close an Opportunity (OPP-003, OPP-004).");
  }

  const existing = await deps.repository.findOpportunityByUuid(input.tenantId, input.opportunityUuid);
  if (!existing) {
    throw new OpportunityNotFoundError(input.opportunityUuid);
  }
  if (isTerminalStage(existing.stage)) {
    throw new InvalidOpportunityStageTransitionError(existing.stage, input.stage);
  }

  const probabilityPercent = OPPORTUNITY_STAGE_PROBABILITY[input.stage];
  const weightedValue = computeWeightedValue(scaled(existing.estimatedValue, MONEY_SCALE), probabilityPercent);

  return deps.repository.updateOpportunity(input.tenantId, existing.uuid, {
    stage: input.stage,
    probabilityPercent,
    weightedValue,
    updatedBy: input.updatedBy ?? null,
  });
}

/**
 * Closes an open Opportunity as `WON`, optionally linking Sales Quotation/Order UUIDs
 * without auto-creating them (OPP-004).
 */
export async function winOpportunity(
  input: {
    tenantId: bigint;
    userUuid: string;
    opportunityUuid: string;
    salesQuotationUuid?: string | null;
    salesOrderUuid?: string | null;
    updatedBy?: bigint | null;
  },
  deps: OpportunityServiceDeps,
): Promise<Opportunity> {
  await requireOpportunityPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    OPPORTUNITY_PERMISSIONS.close,
  );

  const existing = await deps.repository.findOpportunityByUuid(input.tenantId, input.opportunityUuid);
  if (!existing) {
    throw new OpportunityNotFoundError(input.opportunityUuid);
  }
  if (isTerminalStage(existing.stage)) {
    throw new InvalidOpportunityStageTransitionError(existing.stage, OpportunityStage.Won);
  }

  const probabilityPercent = OPPORTUNITY_STAGE_PROBABILITY[OpportunityStage.Won];
  const weightedValue = computeWeightedValue(scaled(existing.estimatedValue, MONEY_SCALE), probabilityPercent);

  return deps.repository.updateOpportunity(input.tenantId, existing.uuid, {
    stage: OpportunityStage.Won,
    probabilityPercent,
    weightedValue,
    salesQuotationUuid: normalizeOptional(input.salesQuotationUuid),
    salesOrderUuid: normalizeOptional(input.salesOrderUuid),
    closedAt: new Date(),
    updatedBy: input.updatedBy ?? null,
  });
}

/**
 * Closes an open Opportunity as `LOST` with a mandatory `lossReason` (OPP-003).
 */
export async function loseOpportunity(
  input: {
    tenantId: bigint;
    userUuid: string;
    opportunityUuid: string;
    lossReason: OpportunityLossReason;
    lossNotes?: string | null;
    updatedBy?: bigint | null;
  },
  deps: OpportunityServiceDeps,
): Promise<Opportunity> {
  await requireOpportunityPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    OPPORTUNITY_PERMISSIONS.close,
  );

  const existing = await deps.repository.findOpportunityByUuid(input.tenantId, input.opportunityUuid);
  if (!existing) {
    throw new OpportunityNotFoundError(input.opportunityUuid);
  }
  if (isTerminalStage(existing.stage)) {
    throw new InvalidOpportunityStageTransitionError(existing.stage, OpportunityStage.Lost);
  }

  const probabilityPercent = OPPORTUNITY_STAGE_PROBABILITY[OpportunityStage.Lost];

  return deps.repository.updateOpportunity(input.tenantId, existing.uuid, {
    stage: OpportunityStage.Lost,
    probabilityPercent,
    weightedValue: "0.0000",
    lossReason: input.lossReason,
    lossNotes: normalizeOptional(input.lossNotes),
    closedAt: new Date(),
    updatedBy: input.updatedBy ?? null,
  });
}
