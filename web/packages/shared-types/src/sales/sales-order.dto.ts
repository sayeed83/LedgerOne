// Mirrors api/src/shared/sales/presentation/dto/ for Chapter 48 — Sales Order (ADR-011).

export enum SalesOrderStatus {
  Draft = "DRAFT",
  Confirmed = "CONFIRMED",
  PartiallyDelivered = "PARTIALLY_DELIVERED",
  Delivered = "DELIVERED",
  Invoiced = "INVOICED",
  Closed = "CLOSED",
  Cancelled = "CANCELLED",
}

export interface SalesOrderLineResponseDto {
  uuid: string;
  productUuid: string;
  warehouseUuid: string;
  priceListUuid: string | null;
  quantityOrdered: string;
  quantityDelivered: string;
  quantityInvoiced: string;
  unitPrice: string;
  isManualPrice: boolean;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SalesOrderResponseDto {
  uuid: string;
  companyUuid: string;
  orderNumber: string;
  currencyUuid: string;
  orderDate: string;
  requestedDeliveryDate: string;
  status: SalesOrderStatus;
  notes: string | null;
  lines: SalesOrderLineResponseDto[];
  createdAt: string;
  updatedAt: string;
}

export interface SalesOrderLineRequestDto {
  productUuid: string;
  warehouseUuid: string;
  priceListUuid?: string | null;
  quantityOrdered: string;
  unitPrice: string;
  isManualPrice?: boolean;
  description?: string | null;
}

export interface CreateSalesOrderRequestDto {
  companyUuid: string;
  customerUuid: string;
  orderNumber: string;
  currencyUuid: string;
  orderDate: string;
  requestedDeliveryDate: string;
  notes?: string | null;
  lines: SalesOrderLineRequestDto[];
}

export interface CreateSalesOrderFromQuotationRequestDto {
  quotationUuid: string;
  orderNumber: string;
  orderDate: string;
  requestedDeliveryDate: string;
  warehouseUuid: string;
  notes?: string | null;
}

export interface UpdateSalesOrderRequestDto {
  currencyUuid?: string;
  orderDate?: string;
  requestedDeliveryDate?: string;
  notes?: string | null;
  lines?: SalesOrderLineRequestDto[];
}

export interface ConfirmSalesOrderRequestDto {
  allowCreditOverride?: boolean;
}
