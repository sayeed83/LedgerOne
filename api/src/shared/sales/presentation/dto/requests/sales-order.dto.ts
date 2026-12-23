import { z } from "zod";
import { calendarDateSchema } from "./price-list-common.schema";

export const salesOrderUuidParamSchema = z.object({
  salesOrderUuid: z.string().uuid(),
});

export const listSalesOrdersByCompanyQuerySchema = z.object({
  companyUuid: z.string().uuid(),
});

export const salesOrderLineRequestSchema = z.object({
  productUuid: z.string().uuid(),
  warehouseUuid: z.string().uuid(),
  priceListUuid: z.string().uuid().nullable().optional(),
  quantityOrdered: z.string().min(1),
  unitPrice: z.string().min(1),
  isManualPrice: z.boolean().optional(),
  description: z.string().max(255).nullable().optional(),
});

export const createSalesOrderRequestSchema = z.object({
  companyUuid: z.string().uuid(),
  customerUuid: z.string().uuid(),
  orderNumber: z.string().min(1).max(50),
  currencyUuid: z.string().uuid(),
  orderDate: calendarDateSchema,
  requestedDeliveryDate: calendarDateSchema,
  notes: z.string().nullable().optional(),
  lines: z.array(salesOrderLineRequestSchema).min(1),
});

export const createSalesOrderFromQuotationRequestSchema = z.object({
  quotationUuid: z.string().uuid(),
  orderNumber: z.string().min(1).max(50),
  orderDate: calendarDateSchema,
  requestedDeliveryDate: calendarDateSchema,
  warehouseUuid: z.string().uuid(),
  notes: z.string().nullable().optional(),
});

export const updateSalesOrderRequestSchema = z.object({
  currencyUuid: z.string().uuid().optional(),
  orderDate: calendarDateSchema.optional(),
  requestedDeliveryDate: calendarDateSchema.optional(),
  notes: z.string().nullable().optional(),
  lines: z.array(salesOrderLineRequestSchema).min(1).optional(),
});

export const confirmSalesOrderRequestSchema = z.object({
  allowCreditOverride: z.boolean().optional(),
});
