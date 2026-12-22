import { z } from "zod";
import { calendarDateSchema } from "./price-list-common.schema";

export const resolvePriceListPriceQuerySchema = z.object({
  productUuid: z.string().uuid(),
  quantity: z.string().min(1),
  transactionDate: calendarDateSchema,
});

export type ResolvePriceListPriceQuery = z.infer<typeof resolvePriceListPriceQuerySchema>;
