import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { Lead } from "../domain/entities/lead.entity";
import { LeadSource } from "../domain/enums/lead-source.enum";
import { LeadStatus } from "../domain/enums/lead-status.enum";
import {
  InvalidLeadStatusTransitionError,
  LeadImmutableError,
  LeadNotFoundError,
  LeadValidationError,
} from "../domain/errors/crm.errors";
import { ICrmRepository } from "../domain/interfaces/crm-repository.interface";
import { LEAD_PERMISSIONS, requireLeadPermission } from "./lead-authorization";

export interface LeadServiceDeps {
  repository: ICrmRepository;
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
}

function normalizeOptional(value: string | null | undefined): string | null {
  if (value === undefined || value === null) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function assertHasContactMethod(email: string | null, phone: string | null): void {
  if (!email && !phone) {
    throw new LeadValidationError("At least one contact method (email or phone) is required for a Lead (Ch.71.8).");
  }
}

export async function createLead(
  input: {
    tenantId: bigint;
    userUuid: string;
    companyUuid: string;
    fullName: string;
    organizationName?: string | null;
    email?: string | null;
    phone?: string | null;
    source: LeadSource;
    ownerUserUuid?: string | null;
    notes?: string | null;
    createdBy?: bigint | null;
  },
  deps: LeadServiceDeps,
): Promise<Lead> {
  await requireLeadPermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, LEAD_PERMISSIONS.create);

  const fullName = input.fullName.trim();
  if (!fullName) {
    throw new LeadValidationError("Lead fullName is required (Ch.71.8).");
  }
  const email = normalizeOptional(input.email);
  const phone = normalizeOptional(input.phone);
  assertHasContactMethod(email, phone);

  return deps.repository.createLead(input.tenantId, {
    companyUuid: input.companyUuid,
    fullName,
    organizationName: normalizeOptional(input.organizationName),
    email,
    phone,
    source: input.source,
    ownerUserUuid: normalizeOptional(input.ownerUserUuid),
    notes: normalizeOptional(input.notes),
    createdBy: input.createdBy ?? null,
  });
}

export async function getLead(
  input: { tenantId: bigint; userUuid: string; leadUuid: string },
  deps: LeadServiceDeps,
): Promise<Lead> {
  await requireLeadPermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, LEAD_PERMISSIONS.view);
  const lead = await deps.repository.findLeadByUuid(input.tenantId, input.leadUuid);
  if (!lead) {
    throw new LeadNotFoundError(input.leadUuid);
  }
  return lead;
}

export async function listLeadsByCompany(
  input: { tenantId: bigint; userUuid: string; companyUuid: string; status?: LeadStatus },
  deps: LeadServiceDeps,
): Promise<Lead[]> {
  await requireLeadPermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, LEAD_PERMISSIONS.view);
  return deps.repository.listLeadsByCompany(input.tenantId, input.companyUuid, input.status);
}

export async function updateLead(
  input: {
    tenantId: bigint;
    userUuid: string;
    leadUuid: string;
    fullName?: string;
    organizationName?: string | null;
    email?: string | null;
    phone?: string | null;
    source?: LeadSource;
    ownerUserUuid?: string | null;
    notes?: string | null;
    updatedBy?: bigint | null;
  },
  deps: LeadServiceDeps,
): Promise<Lead> {
  await requireLeadPermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, LEAD_PERMISSIONS.edit);

  const existing = await deps.repository.findLeadByUuid(input.tenantId, input.leadUuid);
  if (!existing) {
    throw new LeadNotFoundError(input.leadUuid);
  }
  if (existing.status === LeadStatus.Converted) {
    throw new LeadImmutableError(existing.uuid, existing.status);
  }

  const nextFullName = input.fullName !== undefined ? input.fullName.trim() : existing.fullName;
  if (!nextFullName) {
    throw new LeadValidationError("Lead fullName cannot be empty (Ch.71.8).");
  }
  const nextEmail = input.email !== undefined ? normalizeOptional(input.email) : existing.email;
  const nextPhone = input.phone !== undefined ? normalizeOptional(input.phone) : existing.phone;
  assertHasContactMethod(nextEmail, nextPhone);

  return deps.repository.updateLead(input.tenantId, existing.uuid, {
    fullName: nextFullName,
    organizationName: input.organizationName !== undefined ? normalizeOptional(input.organizationName) : undefined,
    email: nextEmail,
    phone: nextPhone,
    source: input.source,
    ownerUserUuid: input.ownerUserUuid !== undefined ? normalizeOptional(input.ownerUserUuid) : undefined,
    notes: input.notes !== undefined ? normalizeOptional(input.notes) : undefined,
    updatedBy: input.updatedBy ?? null,
  });
}

/** Transitions `NEW → CONTACTED` when initial outreach is made (Ch.71.5). */
export async function contactLead(
  input: { tenantId: bigint; userUuid: string; leadUuid: string; updatedBy?: bigint | null },
  deps: LeadServiceDeps,
): Promise<Lead> {
  await requireLeadPermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, LEAD_PERMISSIONS.edit);

  const existing = await deps.repository.findLeadByUuid(input.tenantId, input.leadUuid);
  if (!existing) {
    throw new LeadNotFoundError(input.leadUuid);
  }
  if (existing.status !== LeadStatus.New) {
    throw new InvalidLeadStatusTransitionError(existing.status, LeadStatus.Contacted);
  }

  return deps.repository.updateLead(input.tenantId, existing.uuid, {
    status: LeadStatus.Contacted,
    updatedBy: input.updatedBy ?? null,
  });
}

/**
 * Transitions `CONTACTED → QUALIFIED` or re-qualifies a retained `DISQUALIFIED` Lead (Ch.71.5, Ch.71.12, LED-003).
 */
export async function qualifyLead(
  input: { tenantId: bigint; userUuid: string; leadUuid: string; updatedBy?: bigint | null },
  deps: LeadServiceDeps,
): Promise<Lead> {
  await requireLeadPermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, LEAD_PERMISSIONS.qualify);

  const existing = await deps.repository.findLeadByUuid(input.tenantId, input.leadUuid);
  if (!existing) {
    throw new LeadNotFoundError(input.leadUuid);
  }
  if (existing.status !== LeadStatus.Contacted && existing.status !== LeadStatus.Disqualified) {
    throw new InvalidLeadStatusTransitionError(existing.status, LeadStatus.Qualified);
  }

  return deps.repository.updateLead(input.tenantId, existing.uuid, {
    status: LeadStatus.Qualified,
    disqualificationReason: null,
    updatedBy: input.updatedBy ?? null,
  });
}

/**
 * Retains a Lead as `DISQUALIFIED` rather than deleting it (LED-003).
 */
export async function disqualifyLead(
  input: { tenantId: bigint; userUuid: string; leadUuid: string; reason?: string | null; updatedBy?: bigint | null },
  deps: LeadServiceDeps,
): Promise<Lead> {
  await requireLeadPermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, LEAD_PERMISSIONS.qualify);

  const existing = await deps.repository.findLeadByUuid(input.tenantId, input.leadUuid);
  if (!existing) {
    throw new LeadNotFoundError(input.leadUuid);
  }
  if (
    existing.status !== LeadStatus.New &&
    existing.status !== LeadStatus.Contacted &&
    existing.status !== LeadStatus.Qualified
  ) {
    throw new InvalidLeadStatusTransitionError(existing.status, LeadStatus.Disqualified);
  }

  return deps.repository.updateLead(input.tenantId, existing.uuid, {
    status: LeadStatus.Disqualified,
    disqualificationReason: normalizeOptional(input.reason),
    updatedBy: input.updatedBy ?? null,
  });
}

/**
 * Converts a `QUALIFIED` Lead to an Opportunity (`QUALIFIED → CONVERTED`, LED-002).
 */
export async function convertLead(
  input: {
    tenantId: bigint;
    userUuid: string;
    leadUuid: string;
    opportunityUuid?: string | null;
    updatedBy?: bigint | null;
  },
  deps: LeadServiceDeps,
): Promise<Lead> {
  await requireLeadPermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, LEAD_PERMISSIONS.convert);

  const existing = await deps.repository.findLeadByUuid(input.tenantId, input.leadUuid);
  if (!existing) {
    throw new LeadNotFoundError(input.leadUuid);
  }
  if (existing.status !== LeadStatus.Qualified) {
    throw new InvalidLeadStatusTransitionError(existing.status, LeadStatus.Converted);
  }

  return deps.repository.updateLead(input.tenantId, existing.uuid, {
    status: LeadStatus.Converted,
    convertedOpportunityUuid: normalizeOptional(input.opportunityUuid),
    updatedBy: input.updatedBy ?? null,
  });
}
