import { z } from "zod";
import { OpportunityLossReason, OpportunityStage } from "../../../business/crm-types";

const calendarDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD date")
  .transform((value) => new Date(`${value}T00:00:00.000Z`));

export const opportunityUuidParamSchema = z.object({
  opportunityUuid: z.string().uuid(),
});

export const listOpportunitiesQuerySchema = z.object({
  companyUuid: z.string().uuid(),
  stage: z.nativeEnum(OpportunityStage).optional(),
});

export const createOpportunityRequestSchema = z.object({
  companyUuid: z.string().uuid(),
  crmCustomerUuid: z.string().uuid().nullable().optional(),
  title: z.string().trim().min(1).max(150),
  currencyUuid: z.string().uuid(),
  estimatedValue: z.string().min(1),
  expectedCloseDate: calendarDateSchema,
  ownerUserUuid: z.string().uuid().nullable().optional(),
  notes: z.string().nullable().optional(),
});

export const createOpportunityFromLeadRequestSchema = z.object({
  leadUuid: z.string().uuid(),
  title: z.string().trim().min(1).max(150),
  currencyUuid: z.string().uuid(),
  estimatedValue: z.string().min(1),
  expectedCloseDate: calendarDateSchema,
  ownerUserUuid: z.string().uuid().nullable().optional(),
  notes: z.string().nullable().optional(),
});

export const updateOpportunityRequestSchema = z.object({
  title: z.string().trim().min(1).max(150).optional(),
  crmCustomerUuid: z.string().uuid().nullable().optional(),
  estimatedValue: z.string().min(1).optional(),
  expectedCloseDate: calendarDateSchema.optional(),
  ownerUserUuid: z.string().uuid().nullable().optional(),
  notes: z.string().nullable().optional(),
});

export const updateOpportunityStageRequestSchema = z.object({
  stage: z.nativeEnum(OpportunityStage),
});

export const winOpportunityRequestSchema = z.object({
  salesQuotationUuid: z.string().uuid().nullable().optional(),
  salesOrderUuid: z.string().uuid().nullable().optional(),
});

export const loseOpportunityRequestSchema = z.object({
  lossReason: z.nativeEnum(OpportunityLossReason),
  lossNotes: z.string().trim().max(255).nullable().optional(),
});
