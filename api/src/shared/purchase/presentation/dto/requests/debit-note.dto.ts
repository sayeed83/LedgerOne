import { z } from "zod";
import { DebitNoteReason } from "../../../business/purchase-types";

const calendarDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD date")
  .transform((value) => new Date(`${value}T00:00:00.000Z`));

export const debitNoteUuidParamSchema = z.object({
  debitNoteUuid: z.string().uuid(),
});

export const listDebitNotesQuerySchema = z.object({
  companyUuid: z.string().uuid(),
  purchaseInvoiceUuid: z.string().uuid().optional(),
});

export const createDebitNoteRequestSchema = z.object({
  purchaseInvoiceUuid: z.string().uuid(),
  purchaseReturnUuid: z.string().uuid().nullable().optional(),
  debitNoteNumber: z.string().min(1).max(50),
  postingDate: calendarDateSchema,
  reason: z.nativeEnum(DebitNoteReason),
  notes: z.string().nullable().optional(),
  lines: z
    .array(
      z.object({
        purchaseInvoiceLineUuid: z.string().uuid().nullable().optional(),
        productUuid: z.string().uuid().optional(),
        quantity: z.string().min(1),
        unitPrice: z.string().min(1).optional(),
        taxRate: z.string().min(1).optional(),
        description: z.string().max(255).nullable().optional(),
      }),
    )
    .min(1),
});

export const postDebitNoteRequestSchema = z.object({
  payableAccountUuid: z.string().uuid(),
  inventoryOrExpenseAccountUuid: z.string().uuid(),
  taxInputAccountUuid: z.string().uuid().nullable().optional(),
});
