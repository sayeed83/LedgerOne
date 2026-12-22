import { z } from "zod";
import { calendarDateSchema } from "./price-list-common.schema";

// `effectiveEndDate` distinguishes omitted (`undefined`, leave untouched) from
// `null` (clear to open-ended). Domain/Business rules (future-only edits,
// overlap, base Unit, backdating) remain in `update-price-list-line.service.ts`.
export const updatePriceListLineRequestSchema = z.object({
  productUuid: z.string().uuid().optional(),
  price: z.string().min(1).optional(),
  minimumQuantity: z.string().min(1).optional(),
  effectiveStartDate: calendarDateSchema.optional(),
  effectiveEndDate: calendarDateSchema.nullable().optional(),
});

export type UpdatePriceListLineRequest = z.infer<typeof updatePriceListLineRequestSchema>;
