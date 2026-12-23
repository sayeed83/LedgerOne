import { z } from "zod";
import { SalesOrderStatus } from "../../../business/sales-types";

export const salesOrderLineResponseSchema = z.object({
  uuid: z.string().uuid(),
  productUuid: z.string().uuid(),
  warehouseUuid: z.string().uuid(),
  priceListUuid: z.string().uuid().nullable(),
  quantityOrdered: z.string(),
  quantityDelivered: z.string(),
  quantityInvoiced: z.string(),
  unitPrice: z.string(),
  isManualPrice: z.boolean(),
  description: z.string().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const salesOrderResponseSchema = z.object({
  uuid: z.string().uuid(),
  companyUuid: z.string().uuid(),
  orderNumber: z.string(),
  currencyUuid: z.string().uuid(),
  orderDate: z.string(),
  requestedDeliveryDate: z.string(),
  status: z.nativeEnum(SalesOrderStatus),
  notes: z.string().nullable(),
  lines: z.array(salesOrderLineResponseSchema),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type SalesOrderResponse = z.infer<typeof salesOrderResponseSchema>;

interface SalesOrderLineLike {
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
  createdAt: Date;
  updatedAt: Date;
}

interface SalesOrderLike {
  uuid: string;
  companyUuid: string;
  orderNumber: string;
  currencyUuid: string;
  orderDate: Date;
  requestedDeliveryDate: Date;
  status: SalesOrderStatus;
  notes: string | null;
  lines: SalesOrderLineLike[];
  createdAt: Date;
  updatedAt: Date;
}

function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** Omits internal `id`/`tenantId`/`customerId`/`quotationId`/`salesOrderId`/audit fields (PK-003). */
export function toSalesOrderResponse(order: SalesOrderLike): SalesOrderResponse {
  return {
    uuid: order.uuid,
    companyUuid: order.companyUuid,
    orderNumber: order.orderNumber,
    currencyUuid: order.currencyUuid,
    orderDate: toIsoDate(order.orderDate),
    requestedDeliveryDate: toIsoDate(order.requestedDeliveryDate),
    status: order.status,
    notes: order.notes,
    lines: order.lines.map((line) => ({
      uuid: line.uuid,
      productUuid: line.productUuid,
      warehouseUuid: line.warehouseUuid,
      priceListUuid: line.priceListUuid,
      quantityOrdered: line.quantityOrdered,
      quantityDelivered: line.quantityDelivered,
      quantityInvoiced: line.quantityInvoiced,
      unitPrice: line.unitPrice,
      isManualPrice: line.isManualPrice,
      description: line.description,
      createdAt: line.createdAt,
      updatedAt: line.updatedAt,
    })),
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  };
}
