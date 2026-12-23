import { z } from "zod";
import { calendarDateSchema } from "./price-list-common.schema";

export const deliveryUuidParamSchema = z.object({
  deliveryUuid: z.string().uuid(),
});

export const listDeliveriesQuerySchema = z.object({
  companyUuid: z.string().uuid(),
  salesOrderUuid: z.string().uuid().optional(),
});

export const createDeliveryRequestSchema = z.object({
  salesOrderUuid: z.string().uuid(),
  deliveryNumber: z.string().min(1).max(50),
  deliveryDate: calendarDateSchema,
  shippingAddress: z.string().max(500).nullable().optional(),
  carrierName: z.string().max(120).nullable().optional(),
  trackingNumber: z.string().max(120).nullable().optional(),
  notes: z.string().nullable().optional(),
  lines: z
    .array(
      z.object({
        salesOrderLineUuid: z.string().uuid(),
        quantity: z.string().min(1),
      }),
    )
    .min(1),
});
