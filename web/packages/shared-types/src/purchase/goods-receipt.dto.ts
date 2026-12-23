// Mirrors api/src/shared/purchase/presentation/dto/ for Chapter 57 — Goods Receipt (ADR-020).

export enum GoodsReceiptStatus {
  Received = "RECEIVED",
  Inspected = "INSPECTED",
  Accepted = "ACCEPTED",
  Rejected = "REJECTED",
}

export interface GoodsReceiptLineResponseDto {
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
  createdAt: string;
  updatedAt: string;
}

export interface GoodsReceiptResponseDto {
  uuid: string;
  companyUuid: string;
  receiptNumber: string;
  receiptDate: string;
  status: GoodsReceiptStatus;
  inspectedAt: string | null;
  acceptedAt: string | null;
  notes: string | null;
  lines: GoodsReceiptLineResponseDto[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateGoodsReceiptDto {
  purchaseOrderUuid: string;
  receiptNumber: string;
  receiptDate: string;
  notes?: string | null;
  lines: {
    purchaseOrderLineUuid: string;
    quantityReceived: string;
    batchNumber?: string | null;
  }[];
}

export interface InspectGoodsReceiptDto {
  lines: {
    goodsReceiptLineUuid: string;
    quantityAccepted: string;
    quantityRejected: string;
    inspectionNotes?: string | null;
  }[];
}
