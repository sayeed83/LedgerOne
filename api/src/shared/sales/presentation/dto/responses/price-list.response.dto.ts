import { z } from "zod";

// External response DTO for Price List (05_CODING_STANDARDS.md Ch.16.3,
// 06_DATABASE_STANDARDS.md PK-003) — internal `id`/`tenantId`/`createdBy`/
// `updatedBy`/`deletedAt` are never serialized.
export const priceListResponseSchema = z.object({
  uuid: z.string().uuid(),
  companyUuid: z.string().uuid(),
  name: z.string(),
  currencyUuid: z.string().uuid(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type PriceListResponse = z.infer<typeof priceListResponseSchema>;

/** Structural type so Presentation never imports Domain directly (04_FOLDER_STRUCTURE.md §19.3). */
interface PriceListLike {
  uuid: string;
  companyUuid: string;
  name: string;
  currencyUuid: string;
  createdAt: Date;
  updatedAt: Date;
}

export function toPriceListResponse(priceList: PriceListLike): PriceListResponse {
  return {
    uuid: priceList.uuid,
    companyUuid: priceList.companyUuid,
    name: priceList.name,
    currencyUuid: priceList.currencyUuid,
    createdAt: priceList.createdAt,
    updatedAt: priceList.updatedAt,
  };
}
