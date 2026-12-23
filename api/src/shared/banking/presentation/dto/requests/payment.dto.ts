import { z } from "zod";
import { PaymentRecipientType, ReceiptPaymentMethod } from "../../../business/banking-types";

const calendarDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD date")
  .transform((value) => new Date(`${value}T00:00:00.000Z`));

export const paymentUuidParamSchema = z.object({
  paymentUuid: z.string().uuid(),
});

export const listPaymentsQuerySchema = z.object({
  companyUuid: z.string().uuid(),
});

export const createPaymentRequestSchema = z.object({
  bankAccountUuid: z.string().uuid(),
  paymentNumber: z.string().min(1).max(50),
  paymentDate: calendarDateSchema,
  recipientType: z.nativeEnum(PaymentRecipientType),
  vendorUuid: z.string().uuid().nullable().optional(),
  employeeUuid: z.string().uuid().nullable().optional(),
  counterAccountUuid: z.string().uuid(),
  paymentMethod: z.nativeEnum(ReceiptPaymentMethod),
  amount: z.string().min(1),
  allowOverdraft: z.boolean().optional(),
  requiresApproval: z.boolean().optional(),
  referenceNumber: z.string().max(100).nullable().optional(),
  notes: z.string().nullable().optional(),
  allocations: z
    .array(
      z.object({
        purchaseInvoiceUuid: z.string().uuid(),
        allocatedAmount: z.string().min(1),
      }),
    )
    .optional(),
});

export const rejectPaymentRequestSchema = z.object({
  rejectionReason: z.string().max(500).nullable().optional(),
});
