import { z } from "zod";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

const requiredDate = z.string().regex(ISO_DATE, "Enter a date in YYYY-MM-DD format.");
const optionalDate = z
  .string()
  .refine((value) => value === "" || ISO_DATE.test(value), "Enter a date in YYYY-MM-DD format.");

export const priceListFormSchema = z.object({
  companyUuid: z.string().uuid("Select a Company."),
  name: z.string().min(1, "Name is required.").max(255, "Name must be at most 255 characters."),
  currencyUuid: z.string().uuid("Select a Currency."),
});

export type PriceListFormValues = z.infer<typeof priceListFormSchema>;

export const priceListLineFormSchema = z.object({
  productUuid: z.string().uuid("Select a Product."),
  price: z.string().min(1, "Price is required."),
  minimumQuantity: z.string().min(1, "Minimum quantity is required."),
  effectiveStartDate: requiredDate,
  effectiveEndDate: optionalDate,
});

export type PriceListLineFormValues = z.infer<typeof priceListLineFormSchema>;

export const setPriceListLineEndDateFormSchema = z.object({
  effectiveEndDate: optionalDate,
});

export type SetPriceListLineEndDateFormValues = z.infer<typeof setPriceListLineEndDateFormSchema>;

export const replacePriceListLinePriceFormSchema = z.object({
  price: z.string().min(1, "Replacement price is required."),
  effectiveStartDate: requiredDate,
  effectiveEndDate: optionalDate,
});

export type ReplacePriceListLinePriceFormValues = z.infer<typeof replacePriceListLinePriceFormSchema>;

export const resolvePriceFormSchema = z.object({
  productUuid: z.string().uuid("Select a Product."),
  quantity: z.string().min(1, "Quantity is required."),
  transactionDate: requiredDate,
});

export type ResolvePriceFormValues = z.infer<typeof resolvePriceFormSchema>;
