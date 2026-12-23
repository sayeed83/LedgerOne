import { BankReconciliationStatus } from "../enums/bank-reconciliation-status.enum";
import { BankReconciliationLine } from "./bank-reconciliation-line.entity";

/** Domain entity for a Bank Reconciliation (00_BUSINESS_RULES.md Ch.64, ADR-027). */
export class BankReconciliation {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly companyUuid: string,
    public readonly bankAccountId: bigint,
    public readonly fiscalPeriodUuid: string | null,
    public readonly statementDate: Date,
    public readonly statementEndingBalance: string,
    public readonly systemBalance: string,
    public readonly adjustedSystemBalance: string,
    public readonly timingDifferenceTotal: string,
    public readonly differenceAmount: string,
    public readonly status: BankReconciliationStatus,
    public readonly preparedByUserUuid: string,
    public readonly approvedByUserUuid: string | null,
    public readonly matchedAt: Date | null,
    public readonly completedAt: Date | null,
    public readonly notes: string | null,
    public readonly lines: BankReconciliationLine[],
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly createdBy: bigint | null,
    public readonly updatedBy: bigint | null,
    public readonly deletedAt: Date | null,
  ) {}
}

export interface CreateBankReconciliationProps {
  companyUuid: string;
  bankAccountId: bigint;
  fiscalPeriodUuid?: string | null;
  statementDate: Date;
  statementEndingBalance: string;
  systemBalance: string;
  adjustedSystemBalance: string;
  timingDifferenceTotal: string;
  differenceAmount: string;
  preparedByUserUuid: string;
  notes?: string | null;
  createdBy?: bigint | null;
}

export interface UpdateBankReconciliationProps {
  status?: BankReconciliationStatus;
  systemBalance?: string;
  adjustedSystemBalance?: string;
  timingDifferenceTotal?: string;
  differenceAmount?: string;
  approvedByUserUuid?: string | null;
  matchedAt?: Date | null;
  completedAt?: Date | null;
  notes?: string | null;
  updatedBy?: bigint | null;
}
