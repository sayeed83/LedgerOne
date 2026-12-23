import { z } from "zod";
import { ReceiptPaymentMethod, ReceiptSourceType, ReceiptStatus } from "../../../business/banking-types";

export const receiptAllocationResponseSchema = z.object({
  uuid: z.string().uuid(),
  invoiceUuid: z.string().uuid(),
  allocatedAmount: z.string(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const receiptResponseSchema = z.object({
  uuid: z.string().uuid(),
  companyUuid: z.string().uuid(),
  receiptNumber: z.string(),
  receiptDate: z.string(),
  currencyUuid: z.string().uuid(),
  sourceType: z.nativeEnum(ReceiptSourceType),
  customerUuid: z.string().uuid().nullable(),
  counterAccountUuid: z.string().uuid(),
  collectionUuid: z.string().uuid().nullable(),
  paymentMethod: z.nativeEnum(ReceiptPaymentMethod),
  amount: z.string(),
  referenceNumber: z.string().nullable(),
  notes: z.string().nullable(),
  status: z.nativeEnum(ReceiptStatus),
  journalEntryUuid: z.string().uuid().nullable(),
  postedAt: z.date().nullable(),
  reconciledAt: z.date().nullable(),
  allocations: z.array(receiptAllocationResponseSchema),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type ReceiptResponse = z.infer<typeof receiptResponseSchema>;

interface ReceiptAllocationLike {
  uuid: string;
  invoiceUuid: string;
  allocatedAmount: string;
  createdAt: Date;
  updatedAt: Date;
}

interface ReceiptLike {
  uuid: string;
  companyUuid: string;
  receiptNumber: string;
  receiptDate: Date;
  currencyUuid: string;
  sourceType: ReceiptSourceType;
  customerUuid: string | null;
  counterAccountUuid: string;
  collectionUuid: string | null;
  paymentMethod: ReceiptPaymentMethod;
  amount: string;
  referenceNumber: string | null;
  notes: string | null;
  status: ReceiptStatus;
  journalEntryUuid: string | null;
  postedAt: Date | null;
  reconciledAt: Date | null;
  allocations: ReceiptAllocationLike[];
  createdAt: Date;
  updatedAt: Date;
}

const isoDate = (date: Date) => date.toISOString().slice(0, 10);

/** Omits internal `id`/`tenantId`/`bankAccountId`/audit fields (PK-003). */
export function toReceiptResponse(receipt: ReceiptLike): ReceiptResponse {
  return {
    uuid: receipt.uuid,
    companyUuid: receipt.companyUuid,
    receiptNumber: receipt.receiptNumber,
    receiptDate: isoDate(receipt.receiptDate),
    currencyUuid: receipt.currencyUuid,
    sourceType: receipt.sourceType,
    customerUuid: receipt.customerUuid,
    counterAccountUuid: receipt.counterAccountUuid,
    collectionUuid: receipt.collectionUuid,
    paymentMethod: receipt.paymentMethod,
    amount: receipt.amount,
    referenceNumber: receipt.referenceNumber,
    notes: receipt.notes,
    status: receipt.status,
    journalEntryUuid: receipt.journalEntryUuid,
    postedAt: receipt.postedAt,
    reconciledAt: receipt.reconciledAt,
    allocations: receipt.allocations.map((a) => ({
      uuid: a.uuid,
      invoiceUuid: a.invoiceUuid,
      allocatedAmount: a.allocatedAmount,
      createdAt: a.createdAt,
      updatedAt: a.updatedAt,
    })),
    createdAt: receipt.createdAt,
    updatedAt: receipt.updatedAt,
  };
}
