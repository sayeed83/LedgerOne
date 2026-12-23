// Mirrors api/src/shared/sales/presentation/dto/ for Chapter 49 — Delivery (ADR-012).

export enum DeliveryStatus {
  Prepared = "PREPARED",
  Dispatched = "DISPATCHED",
  Delivered = "DELIVERED",
}

export interface DeliveryLineResponseDto {
  uuid: string;
  productUuid: string;
  warehouseUuid: string;
  quantity: string;
  stockMovementUuid: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DeliveryResponseDto {
  uuid: string;
  companyUuid: string;
  deliveryNumber: string;
  deliveryDate: string;
  status: DeliveryStatus;
  shippingAddress: string | null;
  carrierName: string | null;
  trackingNumber: string | null;
  notes: string | null;
  lines: DeliveryLineResponseDto[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateDeliveryRequestDto {
  salesOrderUuid: string;
  deliveryNumber: string;
  deliveryDate: string;
  shippingAddress?: string | null;
  carrierName?: string | null;
  trackingNumber?: string | null;
  notes?: string | null;
  lines: { salesOrderLineUuid: string; quantity: string }[];
}
