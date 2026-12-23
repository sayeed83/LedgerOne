import { z } from "zod";
import { GoodsReceiptStatus } from "../../../business/purchase-types";

export const goodsReceiptLineResponseSchema = z.object({
  uuid: z.string().uuid(),
  productUuid: z.string().uuid(),
  warehouseUuid: z.string().uuid(),
  quantityReceived: z.string(),
  quantityAccepted: z.string(),
  quantityRejected: z.string(),
  unitCost: z.string(),
  batchNumber: z.string().nullable(),
  stockMovementUuid: z.string().uuid().nullable(),
  inspectionNotes: z.string().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const goodsReceiptResponseSchema = z.object({
  uuid: z.string().uuid(),
  companyUuid: z.string().uuid(),
  receiptNumber: z.string(),
  receiptDate: z.string(),
  status: z.nativeEnum(GoodsReceiptStatus),
  inspectedAt: z.date().nullable(),
  acceptedAt: z.date().nullable(),
  notes: z.string().nullable(),
  lines: z.array(goodsReceiptLineResponseSchema),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type GoodsReceiptResponse = z.infer<typeof goodsReceiptResponseSchema>;

interface LineLike {
  uuid: string;
  productUuid: string;
  warehouseUuid: string;
  quantityReceived: string;
  quantityAccepted: string;
  quantityRejected: string;
  unitCost: string;
  batchNumber: string | null;
  stockMovementUuid: string | null;
  inspectionNotes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

interface ReceiptLike {
  uuid: string;
  companyUuid: string;
  receiptNumber: string;
  receiptDate: Date;
  status: GoodsReceiptStatus;
  inspectedAt: Date | null;
  acceptedAt: Date | null;
  notes: string | null;
  lines: LineLike[];
  createdAt: Date;
  updatedAt: Date;
}

const isoDate = (date: Date) => date.toISOString().slice(0, 10);

/** Omits internal `id`/`tenantId`/`purchaseOrderId`/`purchaseOrderLineId`/audit fields (PK-003). */
export function toGoodsReceiptResponse(receipt: ReceiptLike): GoodsReceiptResponse {
  return {
    uuid: receipt.uuid,
    companyUuid: receipt.companyUuid,
    receiptNumber: receipt.receiptNumber,
    receiptDate: isoDate(receipt.receiptDate),
    status: receipt.status,
    inspectedAt: receipt.inspectedAt,
    acceptedAt: receipt.acceptedAt,
    notes: receipt.notes,
    lines: receipt.lines.map((l) => ({
      uuid: l.uuid,
      productUuid: l.productUuid,
      warehouseUuid: l.warehouseUuid,
      quantityReceived: l.quantityReceived,
      quantityAccepted: l.quantityAccepted,
      quantityRejected: l.quantityRejected,
      unitCost: l.unitCost,
      batchNumber: l.batchNumber,
      stockMovementUuid: l.stockMovementUuid,
      inspectionNotes: l.inspectionNotes,
      createdAt: l.createdAt,
      updatedAt: l.updatedAt,
    })),
    createdAt: receipt.createdAt,
    updatedAt: receipt.updatedAt,
  };
}
