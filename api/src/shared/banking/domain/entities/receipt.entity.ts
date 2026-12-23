import { ReceiptPaymentMethod } from "../enums/receipt-payment-method.enum";
import { ReceiptSourceType } from "../enums/receipt-source-type.enum";
import { ReceiptStatus } from "../enums/receipt-status.enum";
import { ReceiptAllocation } from "./receipt-allocation.entity";

/** Domain entity for a Receipt Voucher (00_BUSINESS_RULES.md Ch.62, ADR-025). */
export class Receipt {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly companyUuid: string,
    public readonly bankAccountId: bigint,
    public readonly receiptNumber: string,
    public readonly receiptDate: Date,
    public readonly currencyUuid: string,
    public readonly sourceType: ReceiptSourceType,
    public readonly customerUuid: string | null,
    public readonly counterAccountUuid: string,
    public readonly collectionUuid: string | null,
    public readonly paymentMethod: ReceiptPaymentMethod,
    public readonly amount: string,
    public readonly referenceNumber: string | null,
    public readonly notes: string | null,
    public readonly status: ReceiptStatus,
    public readonly journalEntryUuid: string | null,
    public readonly postedAt: Date | null,
    public readonly reconciledAt: Date | null,
    public readonly allocations: ReceiptAllocation[],
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly createdBy: bigint | null,
    public readonly updatedBy: bigint | null,
    public readonly deletedAt: Date | null,
  ) {}
}

export interface CreateReceiptProps {
  companyUuid: string;
  bankAccountId: bigint;
  receiptNumber: string;
  receiptDate: Date;
  currencyUuid: string;
  sourceType: ReceiptSourceType;
  customerUuid?: string | null;
  counterAccountUuid: string;
  collectionUuid?: string | null;
  paymentMethod: ReceiptPaymentMethod;
  amount: string;
  referenceNumber?: string | null;
  notes?: string | null;
  createdBy?: bigint | null;
}

export interface UpdateReceiptProps {
  status?: ReceiptStatus;
  journalEntryUuid?: string | null;
  postedAt?: Date | null;
  updatedBy?: bigint | null;
}
