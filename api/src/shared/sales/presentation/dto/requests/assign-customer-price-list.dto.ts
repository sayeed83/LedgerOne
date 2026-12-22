import { z } from "zod";

// `null` clears the Customer's Price List assignment (Ch.46.7 PRC-005).
export const assignCustomerPriceListRequestSchema = z.object({
  priceListUuid: z.string().uuid().nullable(),
});

export type AssignCustomerPriceListRequest = z.infer<typeof assignCustomerPriceListRequestSchema>;
