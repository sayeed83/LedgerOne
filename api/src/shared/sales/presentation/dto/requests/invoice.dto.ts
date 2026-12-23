import { z } from "zod";
import { calendarDateSchema } from "./price-list-common.schema";

export const invoiceUuidParamSchema = z.object({
  invoiceUuid: z.string().uuid(),
});

export const listInvoicesQuerySchema = z.object({
  companyUuid: z.string().uuid(),
  salesOrderUuid: z.string().uuid().optional(),
});

export const createInvoiceRequestSchema = z.object({
  salesOrderUuid: z.string().uuid(),
  deliveryUuid: z.string().uuid().nullable().optional(),
  invoiceNumber: z.string().min(1).max(50),
  postingDate: calendarDateSchema,
  dueDate: calendarDateSchema.nullable().optional(),
  notes: z.string().nullable().optional(),
  lines: z
    .array(
      z.object({
        salesOrderLineUuid: z.string().uuid(),
        quantity: z.string().min(1),
        taxRate: z.string().min(1).optional(),
        description: z.string().max(255).nullable().optional(),
      }),
    )
    .min(1),
});

export const postInvoiceRequestSchema = z.object({
  receivableAccountUuid: z.string().uuid(),
  revenueAccountUuid: z.string().uuid(),
  taxPayableAccountUuid: z.string().uuid().nullable().optional(),
  allowCreditOverride: z.boolean().optional(),
});
