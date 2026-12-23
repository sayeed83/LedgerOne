import { z } from "zod";
import { PurchaseReturnReason } from "../../../business/purchase-types";

const calendarDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD date")
  .transform((value) => new Date(`${value}T00:00:00.000Z`));

export const purchaseReturnUuidParamSchema = z.object({
  purchaseReturnUuid: z.string().uuid(),
});

export const listPurchaseReturnsQuerySchema = z.object({
  companyUuid: z.string().uuid(),
  goodsReceiptUuid: z.string().uuid().optional(),
});

export const createPurchaseReturnRequestSchema = z.object({
  goodsReceiptUuid: z.string().uuid(),
  purchaseInvoiceUuid: z.string().uuid().nullable().optional(),
  returnNumber: z.string().min(1).max(50),
  returnDate: calendarDateSchema,
  reason: z.nativeEnum(PurchaseReturnReason),
  notes: z.string().nullable().optional(),
  lines: z
    .array(
      z.object({
        goodsReceiptLineUuid: z.string().uuid(),
        quantityReturned: z.string().min(1),
        lineNotes: z.string().max(255).nullable().optional(),
      }),
    )
    .min(1),
});

export const completePurchaseReturnRequestSchema = z.object({
  debitNoteNumber: z.string().min(1).max(50),
  purchaseInvoiceUuid: z.string().uuid().nullable().optional(),
});
