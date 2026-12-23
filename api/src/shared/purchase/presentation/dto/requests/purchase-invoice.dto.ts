import { z } from "zod";
import { ItcEligibility } from "../../../business/purchase-types";

const calendarDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD date")
  .transform((value) => new Date(`${value}T00:00:00.000Z`));

export const purchaseInvoiceUuidParamSchema = z.object({
  purchaseInvoiceUuid: z.string().uuid(),
});

export const listPurchaseInvoicesQuerySchema = z.object({
  companyUuid: z.string().uuid(),
  purchaseOrderUuid: z.string().uuid().optional(),
});

export const createPurchaseInvoiceSchema = z.object({
  purchaseOrderUuid: z.string().uuid(),
  goodsReceiptUuid: z.string().uuid().nullable().optional(),
  invoiceNumber: z.string().min(1).max(50),
  postingDate: calendarDateSchema,
  dueDate: calendarDateSchema.nullable().optional(),
  isReverseCharge: z.boolean().optional(),
  itcEligibility: z.nativeEnum(ItcEligibility).optional(),
  itcEligiblePercent: z.string().min(1).optional(),
  taxInvoiceDocumentRef: z.string().max(100).nullable().optional(),
  isTaxDocumentCompliant: z.boolean().optional(),
  notes: z.string().nullable().optional(),
  lines: z
    .array(
      z.object({
        purchaseOrderLineUuid: z.string().uuid(),
        quantity: z.string().min(1),
        unitPrice: z.string().min(1),
        taxRate: z.string().min(1).optional(),
        description: z.string().max(255).nullable().optional(),
      }),
    )
    .min(1),
});

export const postPurchaseInvoiceSchema = z.object({
  inventoryOrExpenseAccountUuid: z.string().uuid(),
  payableAccountUuid: z.string().uuid(),
  taxInputAccountUuid: z.string().uuid().nullable().optional(),
  taxPayableAccountUuid: z.string().uuid().nullable().optional(),
});
