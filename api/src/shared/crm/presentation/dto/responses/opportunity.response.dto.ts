import { z } from "zod";
import { OpportunityLossReason, OpportunityStage } from "../../../business/crm-types";

export const opportunityResponseSchema = z.object({
  uuid: z.string().uuid(),
  companyUuid: z.string().uuid(),
  crmCustomerUuid: z.string().uuid().nullable(),
  title: z.string(),
  currencyUuid: z.string().uuid(),
  stage: z.nativeEnum(OpportunityStage),
  estimatedValue: z.string(),
  probabilityPercent: z.string(),
  weightedValue: z.string(),
  expectedCloseDate: z.string(),
  lossReason: z.nativeEnum(OpportunityLossReason).nullable(),
  lossNotes: z.string().nullable(),
  salesQuotationUuid: z.string().uuid().nullable(),
  salesOrderUuid: z.string().uuid().nullable(),
  closedAt: z.date().nullable(),
  ownerUserUuid: z.string().uuid().nullable(),
  notes: z.string().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type OpportunityResponse = z.infer<typeof opportunityResponseSchema>;

interface OpportunityLike {
  uuid: string;
  companyUuid: string;
  crmCustomerUuid: string | null;
  title: string;
  currencyUuid: string;
  stage: OpportunityStage;
  estimatedValue: string;
  probabilityPercent: string;
  weightedValue: string;
  expectedCloseDate: Date;
  lossReason: OpportunityLossReason | null;
  lossNotes: string | null;
  salesQuotationUuid: string | null;
  salesOrderUuid: string | null;
  closedAt: Date | null;
  ownerUserUuid: string | null;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const isoDate = (date: Date) => date.toISOString().slice(0, 10);

/** Omits internal `id`/`tenantId`/`leadId`/audit fields (PK-003). */
export function toOpportunityResponse(opp: OpportunityLike): OpportunityResponse {
  return {
    uuid: opp.uuid,
    companyUuid: opp.companyUuid,
    crmCustomerUuid: opp.crmCustomerUuid,
    title: opp.title,
    currencyUuid: opp.currencyUuid,
    stage: opp.stage,
    estimatedValue: opp.estimatedValue,
    probabilityPercent: opp.probabilityPercent,
    weightedValue: opp.weightedValue,
    expectedCloseDate: isoDate(opp.expectedCloseDate),
    lossReason: opp.lossReason,
    lossNotes: opp.lossNotes,
    salesQuotationUuid: opp.salesQuotationUuid,
    salesOrderUuid: opp.salesOrderUuid,
    closedAt: opp.closedAt,
    ownerUserUuid: opp.ownerUserUuid,
    notes: opp.notes,
    createdAt: opp.createdAt,
    updatedAt: opp.updatedAt,
  };
}
