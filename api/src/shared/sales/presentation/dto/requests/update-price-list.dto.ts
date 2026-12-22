import { z } from "zod";

// `companyUuid` is deliberately omitted — Price List ownership cannot change.
// Name uniqueness and PRC-006 Currency-locking remain in the Business layer.
export const updatePriceListRequestSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  currencyUuid: z.string().uuid().optional(),
});

export type UpdatePriceListRequest = z.infer<typeof updatePriceListRequestSchema>;
