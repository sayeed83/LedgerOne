import { ChequeDirection } from "../enums/cheque-direction.enum";
import { ChequeStatus } from "../enums/cheque-status.enum";

/** Domain entity for a Cheque instrument (00_BUSINESS_RULES.md Ch.65, ADR-028). */
export class Cheque {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly companyUuid: string,
    public readonly bankAccountId: bigint,
    public readonly receiptId: bigint | null,
    public readonly paymentId: bigint | null,
    public readonly chequeNumber: string,
    public readonly direction: ChequeDirection,
    public readonly issueDate: Date,
    public readonly expectedClearDate: Date | null,
    public readonly amount: string,
    public readonly status: ChequeStatus,
    public readonly clearedAt: Date | null,
    public readonly bouncedAt: Date | null,
    public readonly cancelledAt: Date | null,
    public readonly reversalJournalEntryUuid: string | null,
    public readonly reason: string | null,
    public readonly notes: string | null,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly createdBy: bigint | null,
    public readonly updatedBy: bigint | null,
    public readonly deletedAt: Date | null,
  ) {}
}

export interface CreateChequeProps {
  companyUuid: string;
  bankAccountId: bigint;
  receiptId?: bigint | null;
  paymentId?: bigint | null;
  chequeNumber: string;
  direction: ChequeDirection;
  issueDate: Date;
  expectedClearDate?: Date | null;
  amount: string;
  notes?: string | null;
  createdBy?: bigint | null;
}

export interface UpdateChequeProps {
  status?: ChequeStatus;
  clearedAt?: Date | null;
  bouncedAt?: Date | null;
  cancelledAt?: Date | null;
  reversalJournalEntryUuid?: string | null;
  reason?: string | null;
  updatedBy?: bigint | null;
}
