import { z } from "zod";

export const gstSummaryQuerySchema = z.object({
  companyUuid: z.string().uuid(),
  fiscalPeriodUuid: z.string().uuid(),
  taxPayableAccountUuid: z.string().uuid(),
  taxInputAccountUuid: z.string().uuid(),
});
