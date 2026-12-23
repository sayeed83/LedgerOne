import { z } from "zod";

const calendarDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD date")
  .transform((value) => new Date(`${value}T00:00:00.000Z`));

export const goodsReceiptUuidParamSchema = z.object({
  goodsReceiptUuid: z.string().uuid(),
});

export const listGoodsReceiptsQuerySchema = z.object({
  companyUuid: z.string().uuid(),
  purchaseOrderUuid: z.string().uuid().optional(),
});

export const createGoodsReceiptSchema = z.object({
  purchaseOrderUuid: z.string().uuid(),
  receiptNumber: z.string().min(1).max(50),
  receiptDate: calendarDateSchema,
  notes: z.string().nullable().optional(),
  lines: z
    .array(
      z.object({
        purchaseOrderLineUuid: z.string().uuid(),
        quantityReceived: z.string().min(1),
        batchNumber: z.string().max(100).nullable().optional(),
      }),
    )
    .min(1),
});

export const inspectGoodsReceiptSchema = z.object({
  lines: z
    .array(
      z.object({
        goodsReceiptLineUuid: z.string().uuid(),
        quantityAccepted: z.string().min(1),
        quantityRejected: z.string().min(1),
        inspectionNotes: z.string().max(255).nullable().optional(),
      }),
    )
    .min(1),
});
