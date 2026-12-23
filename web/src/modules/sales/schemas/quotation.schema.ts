import { z } from "zod";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export const quotationLineFormSchema = z.object({
  productUuid: z.string().uuid("Select a Product."),
  quantity: z.string().min(1, "Quantity is required."),
  priceListUuid: z.string().optional(),
  isManualPrice: z.boolean(),
  unitPrice: z.string().optional(),
  description: z.string().max(255, "Description must be at most 255 characters.").optional(),
});

export const quotationFormSchema = z.object({
  companyUuid: z.string().uuid("Select a Company."),
  customerUuid: z.string().uuid("Select a Customer."),
  quotationNumber: z.string().min(1, "Quotation number is required.").max(50, "Max 50 characters."),
  currencyUuid: z.string().uuid("Select a Currency."),
  quotationDate: z.string().regex(ISO_DATE, "Enter a date in YYYY-MM-DD format."),
  validUntil: z.string().regex(ISO_DATE, "Enter a date in YYYY-MM-DD format."),
  notes: z.string().optional(),
  lines: z.array(quotationLineFormSchema).min(1, "Add at least one line item."),
});

export type QuotationFormValues = z.infer<typeof quotationFormSchema>;
export type QuotationLineFormValues = z.infer<typeof quotationLineFormSchema>;
