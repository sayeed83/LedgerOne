import { z } from "zod";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export const salesOrderLineFormSchema = z.object({
  productUuid: z.string().uuid("Select a Product."),
  warehouseUuid: z.string().uuid("Select a Warehouse."),
  quantityOrdered: z.string().min(1, "Quantity is required."),
  unitPrice: z.string().min(1, "Unit price is required."),
  description: z.string().max(255, "Max 255 characters.").optional(),
});

export const salesOrderFormSchema = z.object({
  companyUuid: z.string().uuid("Select a Company."),
  customerUuid: z.string().uuid("Select a Customer."),
  orderNumber: z.string().min(1, "Order number is required.").max(50, "Max 50 characters."),
  currencyUuid: z.string().uuid("Select a Currency."),
  orderDate: z.string().regex(ISO_DATE, "Enter a date in YYYY-MM-DD format."),
  requestedDeliveryDate: z.string().regex(ISO_DATE, "Enter a date in YYYY-MM-DD format."),
  notes: z.string().optional(),
  lines: z.array(salesOrderLineFormSchema).min(1, "Add at least one line item."),
});

export const convertQuotationFormSchema = z.object({
  orderNumber: z.string().min(1, "Order number is required.").max(50, "Max 50 characters."),
  orderDate: z.string().regex(ISO_DATE, "Enter a date in YYYY-MM-DD format."),
  requestedDeliveryDate: z.string().regex(ISO_DATE, "Enter a date in YYYY-MM-DD format."),
  warehouseUuid: z.string().uuid("Select a Warehouse."),
  notes: z.string().optional(),
});

export type SalesOrderFormValues = z.infer<typeof salesOrderFormSchema>;
export type ConvertQuotationFormValues = z.infer<typeof convertQuotationFormSchema>;
