import { z } from "zod";
import { DeliveryStatus } from "../../../business/sales-types";

export const deliveryLineResponseSchema = z.object({
  uuid: z.string().uuid(),
  productUuid: z.string().uuid(),
  warehouseUuid: z.string().uuid(),
  quantity: z.string(),
  stockMovementUuid: z.string().uuid().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const deliveryResponseSchema = z.object({
  uuid: z.string().uuid(),
  companyUuid: z.string().uuid(),
  deliveryNumber: z.string(),
  deliveryDate: z.string(),
  status: z.nativeEnum(DeliveryStatus),
  shippingAddress: z.string().nullable(),
  carrierName: z.string().nullable(),
  trackingNumber: z.string().nullable(),
  notes: z.string().nullable(),
  lines: z.array(deliveryLineResponseSchema),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type DeliveryResponse = z.infer<typeof deliveryResponseSchema>;

interface DeliveryLineLike {
  uuid: string;
  productUuid: string;
  warehouseUuid: string;
  quantity: string;
  stockMovementUuid: string | null;
  createdAt: Date;
  updatedAt: Date;
}

interface DeliveryLike {
  uuid: string;
  companyUuid: string;
  deliveryNumber: string;
  deliveryDate: Date;
  status: DeliveryStatus;
  shippingAddress: string | null;
  carrierName: string | null;
  trackingNumber: string | null;
  notes: string | null;
  lines: DeliveryLineLike[];
  createdAt: Date;
  updatedAt: Date;
}

/** Omits internal `id`/`tenantId`/`salesOrderId`/`salesOrderLineId`/audit fields (PK-003). */
export function toDeliveryResponse(delivery: DeliveryLike): DeliveryResponse {
  return {
    uuid: delivery.uuid,
    companyUuid: delivery.companyUuid,
    deliveryNumber: delivery.deliveryNumber,
    deliveryDate: delivery.deliveryDate.toISOString().slice(0, 10),
    status: delivery.status,
    shippingAddress: delivery.shippingAddress,
    carrierName: delivery.carrierName,
    trackingNumber: delivery.trackingNumber,
    notes: delivery.notes,
    lines: delivery.lines.map((line) => ({
      uuid: line.uuid,
      productUuid: line.productUuid,
      warehouseUuid: line.warehouseUuid,
      quantity: line.quantity,
      stockMovementUuid: line.stockMovementUuid,
      createdAt: line.createdAt,
      updatedAt: line.updatedAt,
    })),
    createdAt: delivery.createdAt,
    updatedAt: delivery.updatedAt,
  };
}
