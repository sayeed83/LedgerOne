import { z } from "zod";
import { PurchaseReturnReason, PurchaseReturnStatus } from "../../../business/purchase-types";

export const purchaseReturnLineResponseSchema = z.object({
  uuid: z.string().uuid(),
  productUuid: z.string().uuid(),
  warehouseUuid: z.string().uuid(),
  quantityReturned: z.string(),
  unitCost: z.string(),
  stockMovementUuid: z.string().uuid().nullable(),
  lineNotes: z.string().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const purchaseReturnResponseSchema = z.object({
  uuid: z.string().uuid(),
  companyUuid: z.string().uuid(),
  returnNumber: z.string(),
  returnDate: z.string(),
  status: z.nativeEnum(PurchaseReturnStatus),
  reason: z.nativeEnum(PurchaseReturnReason),
  debitNoteUuid: z.string().uuid().nullable(),
  shippedAt: z.date().nullable(),
  completedAt: z.date().nullable(),
  notes: z.string().nullable(),
  lines: z.array(purchaseReturnLineResponseSchema),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type PurchaseReturnResponse = z.infer<typeof purchaseReturnResponseSchema>;

interface PurchaseReturnLineLike {
  uuid: string;
  productUuid: string;
  warehouseUuid: string;
  quantityReturned: string;
  unitCost: string;
  stockMovementUuid: string | null;
  lineNotes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

interface PurchaseReturnLike {
  uuid: string;
  companyUuid: string;
  returnNumber: string;
  returnDate: Date;
  status: PurchaseReturnStatus;
  reason: PurchaseReturnReason;
  debitNoteUuid: string | null;
  shippedAt: Date | null;
  completedAt: Date | null;
  notes: string | null;
  lines: PurchaseReturnLineLike[];
  createdAt: Date;
  updatedAt: Date;
}

const isoDate = (date: Date) => date.toISOString().slice(0, 10);

/** Omits internal `id`/`tenantId`/`vendorId`/`goodsReceiptId`/`purchaseInvoiceId`/`goodsReceiptLineId`/audit fields (PK-003). */
export function toPurchaseReturnResponse(purchaseReturn: PurchaseReturnLike): PurchaseReturnResponse {
  return {
    uuid: purchaseReturn.uuid,
    companyUuid: purchaseReturn.companyUuid,
    returnNumber: purchaseReturn.returnNumber,
    returnDate: isoDate(purchaseReturn.returnDate),
    status: purchaseReturn.status,
    reason: purchaseReturn.reason,
    debitNoteUuid: purchaseReturn.debitNoteUuid,
    shippedAt: purchaseReturn.shippedAt,
    completedAt: purchaseReturn.completedAt,
    notes: purchaseReturn.notes,
    lines: purchaseReturn.lines.map((line) => ({
      uuid: line.uuid,
      productUuid: line.productUuid,
      warehouseUuid: line.warehouseUuid,
      quantityReturned: line.quantityReturned,
      unitCost: line.unitCost,
      stockMovementUuid: line.stockMovementUuid,
      lineNotes: line.lineNotes,
      createdAt: line.createdAt,
      updatedAt: line.updatedAt,
    })),
    createdAt: purchaseReturn.createdAt,
    updatedAt: purchaseReturn.updatedAt,
  };
}
