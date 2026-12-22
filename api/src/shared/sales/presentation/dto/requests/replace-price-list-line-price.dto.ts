import { z } from "zod";
import { calendarDateSchema } from "./price-list-common.schema";

// `effectiveStartDate` is the replacement line's first effective date; the
// existing effective line ends the day before (`replace-price-list-line-price.service.ts`).
export const replacePriceListLinePriceRequestSchema = z.object({
  price: z.string().min(1),
  effectiveStartDate: calendarDateSchema,
  effectiveEndDate: calendarDateSchema.nullable().optional(),
});

export type ReplacePriceListLinePriceRequest = z.infer<typeof replacePriceListLinePriceRequestSchema>;
