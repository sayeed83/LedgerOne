import { z } from "zod";

const calendarDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD date")
  .transform((value) => new Date(`${value}T00:00:00.000Z`));

export const resolveTaxRuleQuerySchema = z.object({
  taxGroupUuid: z.string().uuid(),
  transactionDate: calendarDateSchema,
});
