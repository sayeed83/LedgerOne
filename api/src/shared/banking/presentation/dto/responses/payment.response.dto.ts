import { z } from "zod";
import { PaymentRecipientType, PaymentStatus, ReceiptPaymentMethod } from "../../../business/banking-types";

export const paymentAllocationResponseSchema = z.object({
  uuid: z.string().uuid(),
  purchaseInvoiceUuid: z.string().uuid(),
  allocatedAmount: z.string(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const paymentResponseSchema = z.object({
  uuid: z.string().uuid(),
  companyUuid: z.string().uuid(),
  paymentNumber: z.string(),
  paymentDate: z.string(),
  currencyUuid: z.string().uuid(),
  recipientType: z.nativeEnum(PaymentRecipientType),
  vendorUuid: z.string().uuid().nullable(),
  employeeUuid: z.string().uuid().nullable(),
  counterAccountUuid: z.string().uuid(),
  paymentMethod: z.nativeEnum(ReceiptPaymentMethod),
  amount: z.string(),
  allowOverdraft: z.boolean(),
  requiresApproval: z.boolean(),
  initiatorUserUuid: z.string().uuid(),
  approverUserUuid: z.string().uuid().nullable(),
  rejectionReason: z.string().nullable(),
  referenceNumber: z.string().nullable(),
  notes: z.string().nullable(),
  status: z.nativeEnum(PaymentStatus),
  journalEntryUuid: z.string().uuid().nullable(),
  submittedAt: z.date().nullable(),
  decidedAt: z.date().nullable(),
  postedAt: z.date().nullable(),
  reconciledAt: z.date().nullable(),
  allocations: z.array(paymentAllocationResponseSchema),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type PaymentResponse = z.infer<typeof paymentResponseSchema>;

interface PaymentAllocationLike {
  uuid: string;
  purchaseInvoiceUuid: string;
  allocatedAmount: string;
  createdAt: Date;
  updatedAt: Date;
}

interface PaymentLike {
  uuid: string;
  companyUuid: string;
  paymentNumber: string;
  paymentDate: Date;
  currencyUuid: string;
  recipientType: PaymentRecipientType;
  vendorUuid: string | null;
  employeeUuid: string | null;
  counterAccountUuid: string;
  paymentMethod: ReceiptPaymentMethod;
  amount: string;
  allowOverdraft: boolean;
  requiresApproval: boolean;
  initiatorUserUuid: string;
  approverUserUuid: string | null;
  rejectionReason: string | null;
  referenceNumber: string | null;
  notes: string | null;
  status: PaymentStatus;
  journalEntryUuid: string | null;
  submittedAt: Date | null;
  decidedAt: Date | null;
  postedAt: Date | null;
  reconciledAt: Date | null;
  allocations: PaymentAllocationLike[];
  createdAt: Date;
  updatedAt: Date;
}

const isoDate = (date: Date) => date.toISOString().slice(0, 10);

/** Omits internal `id`/`tenantId`/`bankAccountId`/audit fields (PK-003). */
export function toPaymentResponse(payment: PaymentLike): PaymentResponse {
  return {
    uuid: payment.uuid,
    companyUuid: payment.companyUuid,
    paymentNumber: payment.paymentNumber,
    paymentDate: isoDate(payment.paymentDate),
    currencyUuid: payment.currencyUuid,
    recipientType: payment.recipientType,
    vendorUuid: payment.vendorUuid,
    employeeUuid: payment.employeeUuid,
    counterAccountUuid: payment.counterAccountUuid,
    paymentMethod: payment.paymentMethod,
    amount: payment.amount,
    allowOverdraft: payment.allowOverdraft,
    requiresApproval: payment.requiresApproval,
    initiatorUserUuid: payment.initiatorUserUuid,
    approverUserUuid: payment.approverUserUuid,
    rejectionReason: payment.rejectionReason,
    referenceNumber: payment.referenceNumber,
    notes: payment.notes,
    status: payment.status,
    journalEntryUuid: payment.journalEntryUuid,
    submittedAt: payment.submittedAt,
    decidedAt: payment.decidedAt,
    postedAt: payment.postedAt,
    reconciledAt: payment.reconciledAt,
    allocations: payment.allocations.map((a) => ({
      uuid: a.uuid,
      purchaseInvoiceUuid: a.purchaseInvoiceUuid,
      allocatedAmount: a.allocatedAmount,
      createdAt: a.createdAt,
      updatedAt: a.updatedAt,
    })),
    createdAt: payment.createdAt,
    updatedAt: payment.updatedAt,
  };
}
