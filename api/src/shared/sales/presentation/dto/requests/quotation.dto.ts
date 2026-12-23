import { z } from "zod";
import { calendarDateSchema } from "./price-list-common.schema";

export const quotationUuidParamSchema = z.object({
  quotationUuid: z.string().uuid(),
});

export const listQuotationsByCompanyQuerySchema = z.object({
  companyUuid: z.string().uuid(),
});

export const quotationLineRequestSchema = z.object({
  productUuid: z.string().uuid(),
  quantity: z.string().min(1),
  priceListUuid: z.string().uuid().nullable().optional(),
  unitPrice: z.string().min(1).optional(),
  isManualPrice: z.boolean().optional(),
  description: z.string().max(255).nullable().optional(),
});

export const createQuotationRequestSchema = z.object({
  companyUuid: z.string().uuid(),
  customerUuid: z.string().uuid(),
  quotationNumber: z.string().min(1).max(50),
  currencyUuid: z.string().uuid(),
  quotationDate: calendarDateSchema,
  validUntil: calendarDateSchema,
  previousQuotationUuid: z.string().uuid().nullable().optional(),
  notes: z.string().nullable().optional(),
  lines: z.array(quotationLineRequestSchema).min(1),
});

export const updateQuotationRequestSchema = z.object({
  currencyUuid: z.string().uuid().optional(),
  quotationDate: calendarDateSchema.optional(),
  validUntil: calendarDateSchema.optional(),
  notes: z.string().nullable().optional(),
  lines: z.array(quotationLineRequestSchema).min(1).optional(),
});
