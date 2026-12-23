import { z } from "zod";
import { PurchaseOrderStatus } from "../../../business/purchase-types";

export const purchaseOrderLineResponseSchema = z.object({
  uuid: z.string().uuid(),
  productUuid: z.string().uuid(),
  warehouseUuid: z.string().uuid(),
  quantityOrdered: z.string(),
  quantityReceived: z.string(),
  quantityInvoiced: z.string(),
  unitPrice: z.string(),
  description: z.string().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const purchaseOrderResponseSchema = z.object({
  uuid: z.string().uuid(),
  companyUuid: z.string().uuid(),
  orderNumber: z.string(),
  currencyUuid: z.string().uuid(),
  orderDate: z.string(),
  expectedDeliveryDate: z.string(),
  status: z.nativeEnum(PurchaseOrderStatus),
  confirmedAt: z.date().nullable(),
  confirmedByUserUuid: z.string().uuid().nullable(),
  notes: z.string().nullable(),
  lines: z.array(purchaseOrderLineResponseSchema),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type PurchaseOrderResponse = z.infer<typeof purchaseOrderResponseSchema>;

interface LineLike {
  uuid: string;
  productUuid: string;
  warehouseUuid: string;
  quantityOrdered: string;
  quantityReceived: string;
  quantityInvoiced: string;
  unitPrice: string;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
}

interface OrderLike {
  uuid: string;
  companyUuid: string;
  orderNumber: string;
  currencyUuid: string;
  orderDate: Date;
  expectedDeliveryDate: Date;
  status: PurchaseOrderStatus;
  confirmedAt: Date | null;
  confirmedByUserUuid: string | null;
  notes: string | null;
  lines: LineLike[];
  createdAt: Date;
  updatedAt: Date;
}

const isoDate = (date: Date) => date.toISOString().slice(0, 10);

/** Omits internal `id`/`tenantId`/`vendorId`/`purchaseRequestId`/audit fields (PK-003). */
export function toPurchaseOrderResponse(order: OrderLike): PurchaseOrderResponse {
  return {
    uuid: order.uuid,
    companyUuid: order.companyUuid,
    orderNumber: order.orderNumber,
    currencyUuid: order.currencyUuid,
    orderDate: isoDate(order.orderDate),
    expectedDeliveryDate: isoDate(order.expectedDeliveryDate),
    status: order.status,
    confirmedAt: order.confirmedAt,
    confirmedByUserUuid: order.confirmedByUserUuid,
    notes: order.notes,
    lines: order.lines.map((l) => ({
      uuid: l.uuid,
      productUuid: l.productUuid,
      warehouseUuid: l.warehouseUuid,
      quantityOrdered: l.quantityOrdered,
      quantityReceived: l.quantityReceived,
      quantityInvoiced: l.quantityInvoiced,
      unitPrice: l.unitPrice,
      description: l.description,
      createdAt: l.createdAt,
      updatedAt: l.updatedAt,
    })),
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  };
}
