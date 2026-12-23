// Mirrors api/src/shared/purchase/presentation/dto/ for Chapter 60 — Purchase Return (ADR-023).

export enum PurchaseReturnStatus {
  Initiated = "INITIATED",
  Shipped = "SHIPPED",
  Completed = "COMPLETED",
}

export enum PurchaseReturnReason {
  Defect = "DEFECT",
  OverShipment = "OVER_SHIPMENT",
  QualityFailure = "QUALITY_FAILURE",
}

export interface PurchaseReturnLineResponseDto {
  uuid: string;
  productUuid: string;
  warehouseUuid: string;
  quantityReturned: string;
  unitCost: string;
  stockMovementUuid: string | null;
  lineNotes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PurchaseReturnResponseDto {
  uuid: string;
  companyUuid: string;
  returnNumber: string;
  returnDate: string;
  status: PurchaseReturnStatus;
  reason: PurchaseReturnReason;
  debitNoteUuid: string | null;
  shippedAt: string | null;
  completedAt: string | null;
  notes: string | null;
  lines: PurchaseReturnLineResponseDto[];
  createdAt: string;
  updatedAt: string;
}

export interface CreatePurchaseReturnDto {
  goodsReceiptUuid: string;
  purchaseInvoiceUuid?: string | null;
  returnNumber: string;
  returnDate: string;
  reason: PurchaseReturnReason;
  notes?: string | null;
  lines: {
    goodsReceiptLineUuid: string;
    quantityReturned: string;
    lineNotes?: string | null;
  }[];
}

export interface CompletePurchaseReturnDto {
  debitNoteNumber: string;
  purchaseInvoiceUuid?: string | null;
}
