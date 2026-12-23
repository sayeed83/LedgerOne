import { z } from "zod";
import { SalesReturnStatus } from "../../../business/sales-types";

export const salesReturnLineResponseSchema = z.object({
  uuid: z.string().uuid(),
  productUuid: z.string().uuid(),
  warehouseUuid: z.string().uuid(),
  quantityReturned: z.string(),
  quantityResalable: z.string(),
  quantityDamaged: z.string(),
  stockMovementUuid: z.string().uuid().nullable(),
  inspectionNotes: z.string().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const salesReturnResponseSchema = z.object({
  uuid: z.string().uuid(),
  companyUuid: z.string().uuid(),
  warehouseUuid: z.string().uuid(),
  returnNumber: z.string(),
  returnDate: z.string(),
  status: z.nativeEnum(SalesReturnStatus),
  creditNoteUuid: z.string().uuid().nullable(),
  approvedAt: z.date().nullable(),
  receivedAt: z.date().nullable(),
  inspectedAt: z.date().nullable(),
  completedAt: z.date().nullable(),
  reason: z.string().nullable(),
  notes: z.string().nullable(),
  lines: z.array(salesReturnLineResponseSchema),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type SalesReturnResponse = z.infer<typeof salesReturnResponseSchema>;

interface SalesReturnLineLike {
  uuid: string;
  productUuid: string;
  warehouseUuid: string;
  quantityReturned: string;
  quantityResalable: string;
  quantityDamaged: string;
  stockMovementUuid: string | null;
  inspectionNotes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

interface SalesReturnLike {
  uuid: string;
  companyUuid: string;
  warehouseUuid: string;
  returnNumber: string;
  returnDate: Date;
  status: SalesReturnStatus;
  creditNoteUuid: string | null;
  approvedAt: Date | null;
  receivedAt: Date | null;
  inspectedAt: Date | null;
  completedAt: Date | null;
  reason: string | null;
  notes: string | null;
  lines: SalesReturnLineLike[];
  createdAt: Date;
  updatedAt: Date;
}

const isoDate = (date: Date) => date.toISOString().slice(0, 10);

/** Omits internal `id`/`tenantId`/`customerId`/`invoiceId`/`invoiceLineId`/audit fields (PK-003). */
export function toSalesReturnResponse(salesReturn: SalesReturnLike): SalesReturnResponse {
  return {
    uuid: salesReturn.uuid,
    companyUuid: salesReturn.companyUuid,
    warehouseUuid: salesReturn.warehouseUuid,
    returnNumber: salesReturn.returnNumber,
    returnDate: isoDate(salesReturn.returnDate),
    status: salesReturn.status,
    creditNoteUuid: salesReturn.creditNoteUuid,
    approvedAt: salesReturn.approvedAt,
    receivedAt: salesReturn.receivedAt,
    inspectedAt: salesReturn.inspectedAt,
    completedAt: salesReturn.completedAt,
    reason: salesReturn.reason,
    notes: salesReturn.notes,
    lines: salesReturn.lines.map((line) => ({
      uuid: line.uuid,
      productUuid: line.productUuid,
      warehouseUuid: line.warehouseUuid,
      quantityReturned: line.quantityReturned,
      quantityResalable: line.quantityResalable,
      quantityDamaged: line.quantityDamaged,
      stockMovementUuid: line.stockMovementUuid,
      inspectionNotes: line.inspectionNotes,
      createdAt: line.createdAt,
      updatedAt: line.updatedAt,
    })),
    createdAt: salesReturn.createdAt,
    updatedAt: salesReturn.updatedAt,
  };
}
