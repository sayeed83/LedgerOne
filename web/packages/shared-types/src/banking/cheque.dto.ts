// Mirrors api/src/shared/banking/presentation/dto/ for Chapter 65 — Cheques (ADR-028).

export enum ChequeStatus {
  Issued = "ISSUED",
  Cleared = "CLEARED",
  Bounced = "BOUNCED",
  Cancelled = "CANCELLED",
}

export enum ChequeDirection {
  Incoming = "INCOMING",
  Outgoing = "OUTGOING",
}

export interface ChequeResponseDto {
  uuid: string;
  companyUuid: string;
  chequeNumber: string;
  direction: ChequeDirection;
  issueDate: string;
  expectedClearDate: string | null;
  amount: string;
  status: ChequeStatus;
  clearedAt: string | null;
  bouncedAt: string | null;
  cancelledAt: string | null;
  reversalJournalEntryUuid: string | null;
  reason: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateChequeDto {
  receiptUuid?: string | null;
  paymentUuid?: string | null;
  chequeNumber: string;
  issueDate: string;
  expectedClearDate?: string | null;
  notes?: string | null;
}
