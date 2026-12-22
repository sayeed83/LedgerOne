import { z } from "zod";

const ISO_CALENDAR_DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Validates a calendar date string in `YYYY-MM-DD` format and parses it to
 * UTC midnight (ADR-005 §6). Rejects impossible dates (e.g. `2027-02-30`)
 * and full timestamps rather than silently normalizing them.
 */
export const calendarDateSchema = z
  .string()
  .regex(ISO_CALENDAR_DATE, "Expected a calendar date in YYYY-MM-DD format.")
  .refine((value) => {
    const parsed = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
  }, "Expected a valid calendar date.")
  .transform((value) => new Date(`${value}T00:00:00.000Z`));

export const priceListUuidParamSchema = z.object({
  priceListUuid: z.string().uuid(),
});

export const priceListLineParamsSchema = z.object({
  priceListUuid: z.string().uuid(),
  lineUuid: z.string().uuid(),
});

export type PriceListUuidParam = z.infer<typeof priceListUuidParamSchema>;
export type PriceListLineParams = z.infer<typeof priceListLineParamsSchema>;
