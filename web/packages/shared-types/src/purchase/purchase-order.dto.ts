// Mirrors api/src/shared/purchase/presentation/dto/ for Chapter 56 — Purchase Order (ADR-019).

export enum PurchaseOrderStatus {
  Draft = "DRAFT",
  Confirmed = "CONFIRMED",
  PartiallyReceived = "PARTIALLY_RECEIVED",
  Received = "RECEIVED",
  Invoiced = "INVOICED",
  Closed = "CLOSED",
  Cancelled = "CANCELLED",
}

export interface PurchaseOrderLineResponseDto {
  uuid: string;
  productUuid: string;
  warehouseUuid: string;
  quantityOrdered: string;
  quantityReceived: string;
  quantityInvoiced: string;
  unitPrice: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PurchaseOrderResponseDto {
  uuid: string;
  companyUuid: string;
  orderNumber: string;
  currencyUuid: string;
  orderDate: string;
  expectedDeliveryDate: string;
  status: PurchaseOrderStatus;
  confirmedAt: string | null;
  confirmedByUserUuid: string | null;
  notes: string | null;
  lines: PurchaseOrderLineResponseDto[];
  createdAt: string;
  updatedAt: string;
}

export interface CreatePurchaseOrderDto {
  companyUuid: string;
  vendorUuid: string;
  orderNumber: string;
  currencyUuid: string;
  orderDate: string;
  expectedDeliveryDate: string;
  notes?: string | null;
  lines: {
    productUuid: string;
    warehouseUuid: string;
    quantityOrdered: string;
    unitPrice: string;
    description?: string | null;
  }[];
}

export interface CreatePurchaseOrderFromRequestDto {
  purchaseRequestUuid: string;
  vendorUuid: string;
  warehouseUuid: string;
  orderNumber: string;
  currencyUuid: string;
  orderDate: string;
  expectedDeliveryDate: string;
  defaultUnitPrice?: string;
  notes?: string | null;
}
