// Mirrors api/src/shared/sales/presentation/dto/ for Chapter 52 — Sales Return (ADR-015).

export enum SalesReturnStatus {
  Requested = "REQUESTED",
  Approved = "APPROVED",
  Received = "RECEIVED",
  Inspected = "INSPECTED",
  Completed = "COMPLETED",
}

export interface SalesReturnLineResponseDto {
  uuid: string;
  productUuid: string;
  warehouseUuid: string;
  quantityReturned: string;
  quantityResalable: string;
  quantityDamaged: string;
  stockMovementUuid: string | null;
  inspectionNotes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SalesReturnResponseDto {
  uuid: string;
  companyUuid: string;
  warehouseUuid: string;
  returnNumber: string;
  returnDate: string;
  status: SalesReturnStatus;
  creditNoteUuid: string | null;
  approvedAt: string | null;
  receivedAt: string | null;
  inspectedAt: string | null;
  completedAt: string | null;
  reason: string | null;
  notes: string | null;
  lines: SalesReturnLineResponseDto[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateSalesReturnRequestDto {
  invoiceUuid: string;
  warehouseUuid: string;
  returnNumber: string;
  returnDate: string;
  reason?: string | null;
  notes?: string | null;
  lines: {
    invoiceLineUuid: string;
    quantityReturned: string;
    warehouseUuid?: string;
  }[];
}

export interface InspectSalesReturnRequestDto {
  lines: {
    salesReturnLineUuid: string;
    quantityResalable: string;
    quantityDamaged: string;
    inspectionNotes?: string | null;
  }[];
}

export interface CompleteSalesReturnRequestDto {
  creditNoteNumber: string;
}
