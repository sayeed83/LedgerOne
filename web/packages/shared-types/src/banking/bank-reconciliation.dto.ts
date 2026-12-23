// Mirrors api/src/shared/banking/presentation/dto/ for Chapter 64 — Reconciliation (ADR-027).

export enum BankReconciliationStatus {
  InProgress = "IN_PROGRESS",
  Matched = "MATCHED",
  Completed = "COMPLETED",
}

export enum BankReconciliationLineType {
  Receipt = "RECEIPT",
  Payment = "PAYMENT",
  BankFee = "BANK_FEE",
  Interest = "INTEREST",
  TimingDifference = "TIMING_DIFFERENCE",
  Adjustment = "ADJUSTMENT",
}

export interface BankReconciliationLineResponseDto {
  uuid: string;
  lineType: BankReconciliationLineType;
  referenceUuid: string | null;
  description: string;
  amount: string;
  isCleared: boolean;
  journalEntryUuid: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BankReconciliationResponseDto {
  uuid: string;
  companyUuid: string;
  fiscalPeriodUuid: string | null;
  statementDate: string;
  statementEndingBalance: string;
  systemBalance: string;
  adjustedSystemBalance: string;
  timingDifferenceTotal: string;
  differenceAmount: string;
  status: BankReconciliationStatus;
  preparedByUserUuid: string;
  approvedByUserUuid: string | null;
  matchedAt: string | null;
  completedAt: string | null;
  notes: string | null;
  lines: BankReconciliationLineResponseDto[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateBankReconciliationDto {
  bankAccountUuid: string;
  fiscalPeriodUuid?: string | null;
  statementDate: string;
  statementEndingBalance: string;
  notes?: string | null;
}

export interface MatchBankReconciliationDto {
  lines: {
    lineType: BankReconciliationLineType;
    referenceUuid?: string | null;
    description: string;
    amount: string;
    isCleared?: boolean;
    journalEntryUuid?: string | null;
  }[];
}
