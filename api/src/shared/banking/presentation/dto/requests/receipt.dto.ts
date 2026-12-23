import { z } from "zod";
import { ReceiptPaymentMethod, ReceiptSourceType } from "../../../business/banking-types";

const calendarDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD date")
  .transform((value) => new Date(`${value}T00:00:00.000Z`));

export const receiptUuidParamSchema = z.object({
  receiptUuid: z.string().uuid(),
});

export const listReceiptsQuerySchema = z.object({
  companyUuid: z.string().uuid(),
});

export const createReceiptRequestSchema = z.object({
  bankAccountUuid: z.string().uuid(),
  receiptNumber: z.string().min(1).max(50),
  receiptDate: calendarDateSchema,
  sourceType: z.nativeEnum(ReceiptSourceType),
  customerUuid: z.string().uuid().nullable().optional(),
  counterAccountUuid: z.string().uuid(),
  collectionUuid: z.string().uuid().nullable().optional(),
  paymentMethod: z.nativeEnum(ReceiptPaymentMethod),
  amount: z.string().min(1),
  referenceNumber: z.string().max(100).nullable().optional(),
  notes: z.string().nullable().optional(),
  allocations: z
    .array(
      z.object({
        invoiceUuid: z.string().uuid(),
        allocatedAmount: z.string().min(1),
      }),
    )
    .optional(),
});
