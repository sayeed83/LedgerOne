import { CreditNoteReason } from "../enums/credit-note-reason.enum";
import { CreditNoteStatus } from "../enums/credit-note-status.enum";
import { CreditNoteLine } from "./credit-note-line.entity";

/** Domain entity for a Credit Note (00_BUSINESS_RULES.md Ch.51, ADR-014). */
export class CreditNote {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly companyUuid: string,
    public readonly customerId: bigint,
    public readonly invoiceId: bigint,
    public readonly salesReturnUuid: string | null,
    public readonly creditNoteNumber: string,
    public readonly currencyUuid: string,
    public readonly postingDate: Date,
    public readonly reason: CreditNoteReason,
    public readonly subtotalAmount: string,
    public readonly taxAmount: string,
    public readonly totalAmount: string,
    public readonly status: CreditNoteStatus,
    public readonly journalEntryUuid: string | null,
    public readonly appliedAt: Date | null,
    public readonly notes: string | null,
    public readonly lines: CreditNoteLine[],
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly createdBy: bigint | null,
    public readonly updatedBy: bigint | null,
    public readonly deletedAt: Date | null,
  ) {}
}

export interface CreateCreditNoteProps {
  companyUuid: string;
  customerId: bigint;
  invoiceId: bigint;
  salesReturnUuid?: string | null;
  creditNoteNumber: string;
  currencyUuid: string;
  postingDate: Date;
  reason: CreditNoteReason;
  subtotalAmount: string;
  taxAmount: string;
  totalAmount: string;
  notes?: string | null;
  createdBy?: bigint | null;
}

export interface UpdateCreditNoteProps {
  status?: CreditNoteStatus;
  journalEntryUuid?: string | null;
  appliedAt?: Date | null;
  updatedBy?: bigint | null;
}
