import { z } from "zod";
import { BankReconciliationLineType } from "../../../business/banking-types";

const calendarDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD date")
  .transform((value) => new Date(`${value}T00:00:00.000Z`));

export const reconciliationUuidParamSchema = z.object({
  reconciliationUuid: z.string().uuid(),
});

export const reconciliationLineParamSchema = z.object({
  reconciliationUuid: z.string().uuid(),
  lineUuid: z.string().uuid(),
});

export const listReconciliationsQuerySchema = z.object({
  companyUuid: z.string().uuid(),
});

export const createReconciliationRequestSchema = z.object({
  bankAccountUuid: z.string().uuid(),
  fiscalPeriodUuid: z.string().uuid().nullable().optional(),
  statementDate: calendarDateSchema,
  statementEndingBalance: z.string().min(1),
  notes: z.string().nullable().optional(),
});

export const matchReconciliationRequestSchema = z.object({
  lines: z.array(
    z.object({
      lineType: z.nativeEnum(BankReconciliationLineType),
      referenceUuid: z.string().uuid().nullable().optional(),
      description: z.string().min(1).max(255),
      amount: z.string().min(1),
      isCleared: z.boolean().optional(),
      journalEntryUuid: z.string().uuid().nullable().optional(),
    }),
  ),
});

export const postReconciliationAdjustmentRequestSchema = z.object({
  counterAccountUuid: z.string().uuid(),
});
