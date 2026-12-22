import { z } from "zod";

// External response DTO for Price List Line (05_CODING_STANDARDS.md Ch.16.3,
// 06_DATABASE_STANDARDS.md PK-003) — internal `id`/`tenantId`/`priceListId`/
// `createdBy`/`updatedBy`/`deletedAt` are never serialized. Effective dates
// serialize as `YYYY-MM-DD` calendar date strings (ADR-005 §6).
export const priceListLineResponseSchema = z.object({
  uuid: z.string().uuid(),
  productUuid: z.string().uuid(),
  price: z.string(),
  minimumQuantity: z.string(),
  effectiveStartDate: z.string(),
  effectiveEndDate: z.string().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type PriceListLineResponse = z.infer<typeof priceListLineResponseSchema>;

/** Structural type so Presentation never imports Domain directly (04_FOLDER_STRUCTURE.md §19.3). */
interface PriceListLineLike {
  uuid: string;
  productUuid: string;
  price: string;
  minimumQuantity: string;
  effectiveStartDate: Date;
  effectiveEndDate: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

function toIsoCalendarDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function toPriceListLineResponse(line: PriceListLineLike): PriceListLineResponse {
  return {
    uuid: line.uuid,
    productUuid: line.productUuid,
    price: line.price,
    minimumQuantity: line.minimumQuantity,
    effectiveStartDate: toIsoCalendarDate(line.effectiveStartDate),
    effectiveEndDate: line.effectiveEndDate === null ? null : toIsoCalendarDate(line.effectiveEndDate),
    createdAt: line.createdAt,
    updatedAt: line.updatedAt,
  };
}
