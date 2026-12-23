import { PaymentMethod } from "../enums/payment-method.enum";
import { CollectionAllocation } from "./collection-allocation.entity";

/** Domain entity for a Customer payment Collection (00_BUSINESS_RULES.md Ch.53, ADR-016). */
export class Collection {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly companyUuid: string,
    public readonly customerId: bigint,
    public readonly collectionNumber: string,
    public readonly currencyUuid: string,
    public readonly collectionDate: Date,
    public readonly paymentMethod: PaymentMethod,
    public readonly totalAmount: string,
    public readonly allocatedAmount: string,
    public readonly unallocatedAmount: string,
    public readonly referenceNumber: string | null,
    public readonly receiptVoucherUuid: string | null,
    public readonly journalEntryUuid: string | null,
    public readonly notes: string | null,
    public readonly allocations: CollectionAllocation[],
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly createdBy: bigint | null,
    public readonly updatedBy: bigint | null,
    public readonly deletedAt: Date | null,
  ) {}
}

export interface CreateCollectionProps {
  companyUuid: string;
  customerId: bigint;
  collectionNumber: string;
  currencyUuid: string;
  collectionDate: Date;
  paymentMethod: PaymentMethod;
  totalAmount: string;
  allocatedAmount: string;
  unallocatedAmount: string;
  referenceNumber?: string | null;
  receiptVoucherUuid?: string | null;
  journalEntryUuid?: string | null;
  notes?: string | null;
  createdBy?: bigint | null;
}

export interface UpdateCollectionProps {
  allocatedAmount?: string;
  unallocatedAmount?: string;
  journalEntryUuid?: string | null;
  updatedBy?: bigint | null;
}
