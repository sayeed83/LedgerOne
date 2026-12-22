import { z } from "zod";
import { calendarDateSchema } from "./price-list-common.schema";

// Explicit `null` makes the line open-ended (Ch.46.7 PRC-007(c)).
export const setPriceListLineEndDateRequestSchema = z.object({
  effectiveEndDate: calendarDateSchema.nullable(),
});

export type SetPriceListLineEndDateRequest = z.infer<typeof setPriceListLineEndDateRequestSchema>;
