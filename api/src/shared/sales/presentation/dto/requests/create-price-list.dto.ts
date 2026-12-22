import { z } from "zod";

// Shape-only request validation — `tenantId`/`userUuid` come exclusively from
// the authenticated server context (ADR-008 §6), never from this body.
// Business ownership, uniqueness, and Currency checks remain in the Business
// layer (`create-price-list.service.ts`).
export const createPriceListRequestSchema = z.object({
  companyUuid: z.string().uuid(),
  name: z.string().min(1).max(255),
  currencyUuid: z.string().uuid(),
});

export type CreatePriceListRequest = z.infer<typeof createPriceListRequestSchema>;
