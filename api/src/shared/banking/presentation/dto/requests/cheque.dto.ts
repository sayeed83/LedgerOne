import { z } from "zod";

const calendarDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD date")
  .transform((value) => new Date(`${value}T00:00:00.000Z`));

export const chequeUuidParamSchema = z.object({
  chequeUuid: z.string().uuid(),
});

export const listChequesQuerySchema = z.object({
  companyUuid: z.string().uuid(),
});

export const createChequeRequestSchema = z.object({
  receiptUuid: z.string().uuid().nullable().optional(),
  paymentUuid: z.string().uuid().nullable().optional(),
  chequeNumber: z.string().min(1).max(50),
  issueDate: calendarDateSchema,
  expectedClearDate: calendarDateSchema.nullable().optional(),
  notes: z.string().nullable().optional(),
});

export const chequeReasonRequestSchema = z.object({
  reason: z.string().max(255).nullable().optional(),
});
