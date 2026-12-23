import { z } from "zod";
import { PaymentMethod } from "../../../business/sales-types";

export const collectionAllocationResponseSchema = z.object({
  uuid: z.string().uuid(),
  allocatedAmount: z.string(),
  allocatedAt: z.date(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const collectionResponseSchema = z.object({
  uuid: z.string().uuid(),
  companyUuid: z.string().uuid(),
  collectionNumber: z.string(),
  currencyUuid: z.string().uuid(),
  collectionDate: z.string(),
  paymentMethod: z.nativeEnum(PaymentMethod),
  totalAmount: z.string(),
  allocatedAmount: z.string(),
  unallocatedAmount: z.string(),
  referenceNumber: z.string().nullable(),
  receiptVoucherUuid: z.string().uuid().nullable(),
  journalEntryUuid: z.string().uuid().nullable(),
  notes: z.string().nullable(),
  allocations: z.array(collectionAllocationResponseSchema),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type CollectionResponse = z.infer<typeof collectionResponseSchema>;

interface AllocationLike {
  uuid: string;
  allocatedAmount: string;
  allocatedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

interface CollectionLike {
  uuid: string;
  companyUuid: string;
  collectionNumber: string;
  currencyUuid: string;
  collectionDate: Date;
  paymentMethod: PaymentMethod;
  totalAmount: string;
  allocatedAmount: string;
  unallocatedAmount: string;
  referenceNumber: string | null;
  receiptVoucherUuid: string | null;
  journalEntryUuid: string | null;
  notes: string | null;
  allocations: AllocationLike[];
  createdAt: Date;
  updatedAt: Date;
}

const isoDate = (date: Date) => date.toISOString().slice(0, 10);

/** Omits internal `id`/`tenantId`/`customerId`/`collectionId`/`invoiceId`/audit fields (PK-003). */
export function toCollectionResponse(collection: CollectionLike): CollectionResponse {
  return {
    uuid: collection.uuid,
    companyUuid: collection.companyUuid,
    collectionNumber: collection.collectionNumber,
    currencyUuid: collection.currencyUuid,
    collectionDate: isoDate(collection.collectionDate),
    paymentMethod: collection.paymentMethod,
    totalAmount: collection.totalAmount,
    allocatedAmount: collection.allocatedAmount,
    unallocatedAmount: collection.unallocatedAmount,
    referenceNumber: collection.referenceNumber,
    receiptVoucherUuid: collection.receiptVoucherUuid,
    journalEntryUuid: collection.journalEntryUuid,
    notes: collection.notes,
    allocations: collection.allocations.map((alloc) => ({
      uuid: alloc.uuid,
      allocatedAmount: alloc.allocatedAmount,
      allocatedAt: alloc.allocatedAt,
      createdAt: alloc.createdAt,
      updatedAt: alloc.updatedAt,
    })),
    createdAt: collection.createdAt,
    updatedAt: collection.updatedAt,
  };
}
