import { z } from "zod";
import { CreditNoteReason } from "../../../business/sales-types";
import { calendarDateSchema } from "./price-list-common.schema";

export const creditNoteUuidParamSchema = z.object({
  creditNoteUuid: z.string().uuid(),
});

export const listCreditNotesQuerySchema = z.object({
  companyUuid: z.string().uuid(),
  invoiceUuid: z.string().uuid().optional(),
});

export const createCreditNoteRequestSchema = z.object({
  invoiceUuid: z.string().uuid(),
  salesReturnUuid: z.string().uuid().nullable().optional(),
  creditNoteNumber: z.string().min(1).max(50),
  postingDate: calendarDateSchema,
  reason: z.nativeEnum(CreditNoteReason),
  notes: z.string().nullable().optional(),
  lines: z
    .array(
      z.object({
        invoiceLineUuid: z.string().uuid().nullable().optional(),
        productUuid: z.string().uuid().optional(),
        quantity: z.string().min(1),
        unitPrice: z.string().min(1).optional(),
        taxRate: z.string().min(1).optional(),
        description: z.string().max(255).nullable().optional(),
      }),
    )
    .min(1),
});

export const postCreditNoteRequestSchema = z.object({
  receivableAccountUuid: z.string().uuid(),
  revenueAccountUuid: z.string().uuid(),
  taxPayableAccountUuid: z.string().uuid().nullable().optional(),
});
