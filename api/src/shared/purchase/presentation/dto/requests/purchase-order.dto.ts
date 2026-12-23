import { z } from "zod";

const calendarDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD date")
  .transform((value) => new Date(`${value}T00:00:00.000Z`));

export const purchaseOrderUuidParamSchema = z.object({
  purchaseOrderUuid: z.string().uuid(),
});

export const listPurchaseOrdersQuerySchema = z.object({
  companyUuid: z.string().uuid(),
});

const lineSchema = z.object({
  productUuid: z.string().uuid(),
  warehouseUuid: z.string().uuid(),
  quantityOrdered: z.string().min(1),
  unitPrice: z.string().min(1),
  description: z.string().max(255).nullable().optional(),
});

export const createPurchaseOrderSchema = z.object({
  companyUuid: z.string().uuid(),
  vendorUuid: z.string().uuid(),
  orderNumber: z.string().min(1).max(50),
  currencyUuid: z.string().uuid(),
  orderDate: calendarDateSchema,
  expectedDeliveryDate: calendarDateSchema,
  notes: z.string().nullable().optional(),
  lines: z.array(lineSchema).min(1),
});

export const createPurchaseOrderFromRequestSchema = z.object({
  purchaseRequestUuid: z.string().uuid(),
  vendorUuid: z.string().uuid(),
  warehouseUuid: z.string().uuid(),
  orderNumber: z.string().min(1).max(50),
  currencyUuid: z.string().uuid(),
  orderDate: calendarDateSchema,
  expectedDeliveryDate: calendarDateSchema,
  defaultUnitPrice: z.string().min(1).optional(),
  notes: z.string().nullable().optional(),
});

export const updatePurchaseOrderSchema = z.object({
  currencyUuid: z.string().uuid().optional(),
  orderDate: calendarDateSchema.optional(),
  expectedDeliveryDate: calendarDateSchema.optional(),
  notes: z.string().nullable().optional(),
  lines: z.array(lineSchema).min(1).optional(),
});
