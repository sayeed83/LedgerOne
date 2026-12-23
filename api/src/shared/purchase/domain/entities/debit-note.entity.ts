import { DebitNoteReason } from "../enums/debit-note-reason.enum";
import { DebitNoteStatus } from "../enums/debit-note-status.enum";
import { DebitNoteLine } from "./debit-note-line.entity";

/** Domain entity for a Debit Note (00_BUSINESS_RULES.md Ch.59, ADR-022). */
export class DebitNote {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly companyUuid: string,
    public readonly vendorId: bigint,
    public readonly purchaseInvoiceId: bigint,
    public readonly purchaseReturnUuid: string | null,
    public readonly debitNoteNumber: string,
    public readonly currencyUuid: string,
    public readonly postingDate: Date,
    public readonly reason: DebitNoteReason,
    public readonly subtotalAmount: string,
    public readonly taxAmount: string,
    public readonly totalAmount: string,
    public readonly status: DebitNoteStatus,
    public readonly journalEntryUuid: string | null,
    public readonly appliedAt: Date | null,
    public readonly notes: string | null,
    public readonly lines: DebitNoteLine[],
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly createdBy: bigint | null,
    public readonly updatedBy: bigint | null,
    public readonly deletedAt: Date | null,
  ) {}
}

export interface CreateDebitNoteProps {
  companyUuid: string;
  vendorId: bigint;
  purchaseInvoiceId: bigint;
  purchaseReturnUuid?: string | null;
  debitNoteNumber: string;
  currencyUuid: string;
  postingDate: Date;
  reason: DebitNoteReason;
  subtotalAmount: string;
  taxAmount: string;
  totalAmount: string;
  notes?: string | null;
  createdBy?: bigint | null;
}

export interface UpdateDebitNoteProps {
  status?: DebitNoteStatus;
  journalEntryUuid?: string | null;
  appliedAt?: Date | null;
  updatedBy?: bigint | null;
}
