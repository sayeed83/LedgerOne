import { z } from "zod";
import { calendarDateSchema } from "./price-list-common.schema";

// `price` and `minimumQuantity` are validated only for non-empty string shape
// here — numeric/range/non-negativity invariants are enforced once by the
// Business layer (`add-price-list-line.service.ts`), matching
// `create-customer.dto.ts` and `create-tax-rule.dto.ts`.
export const addPriceListLineRequestSchema = z.object({
  productUuid: z.string().uuid(),
  price: z.string().min(1),
  minimumQuantity: z.string().min(1),
  effectiveStartDate: calendarDateSchema,
  effectiveEndDate: calendarDateSchema.nullable().optional(),
});

export type AddPriceListLineRequest = z.infer<typeof addPriceListLineRequestSchema>;
