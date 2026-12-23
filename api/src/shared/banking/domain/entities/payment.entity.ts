import { PaymentRecipientType } from "../enums/payment-recipient-type.enum";
import { PaymentStatus } from "../enums/payment-status.enum";
import { ReceiptPaymentMethod } from "../enums/receipt-payment-method.enum";
import { PaymentAllocation } from "./payment-allocation.entity";

/** Domain entity for a Payment Voucher (00_BUSINESS_RULES.md Ch.63, ADR-026). */
export class Payment {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly companyUuid: string,
    public readonly bankAccountId: bigint,
    public readonly paymentNumber: string,
    public readonly paymentDate: Date,
    public readonly currencyUuid: string,
    public readonly recipientType: PaymentRecipientType,
    public readonly vendorUuid: string | null,
    public readonly employeeUuid: string | null,
    public readonly counterAccountUuid: string,
    public readonly paymentMethod: ReceiptPaymentMethod,
    public readonly amount: string,
    public readonly allowOverdraft: boolean,
    public readonly requiresApproval: boolean,
    public readonly initiatorUserUuid: string,
    public readonly approverUserUuid: string | null,
    public readonly rejectionReason: string | null,
    public readonly referenceNumber: string | null,
    public readonly notes: string | null,
    public readonly status: PaymentStatus,
    public readonly journalEntryUuid: string | null,
    public readonly submittedAt: Date | null,
    public readonly decidedAt: Date | null,
    public readonly postedAt: Date | null,
    public readonly reconciledAt: Date | null,
    public readonly allocations: PaymentAllocation[],
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly createdBy: bigint | null,
    public readonly updatedBy: bigint | null,
    public readonly deletedAt: Date | null,
  ) {}
}

export interface CreatePaymentProps {
  companyUuid: string;
  bankAccountId: bigint;
  paymentNumber: string;
  paymentDate: Date;
  currencyUuid: string;
  recipientType: PaymentRecipientType;
  vendorUuid?: string | null;
  employeeUuid?: string | null;
  counterAccountUuid: string;
  paymentMethod: ReceiptPaymentMethod;
  amount: string;
  allowOverdraft: boolean;
  requiresApproval: boolean;
  initiatorUserUuid: string;
  referenceNumber?: string | null;
  notes?: string | null;
  createdBy?: bigint | null;
}

export interface UpdatePaymentProps {
  status?: PaymentStatus;
  approverUserUuid?: string | null;
  rejectionReason?: string | null;
  journalEntryUuid?: string | null;
  submittedAt?: Date | null;
  decidedAt?: Date | null;
  postedAt?: Date | null;
  updatedBy?: bigint | null;
}
