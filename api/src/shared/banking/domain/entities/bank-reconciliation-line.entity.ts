import { BankReconciliationLineType } from "../enums/bank-reconciliation-line-type.enum";

/** Domain entity for a Bank Reconciliation line (Ch.64, ADR-027). */
export class BankReconciliationLine {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly reconciliationId: bigint,
    public readonly lineType: BankReconciliationLineType,
    public readonly referenceUuid: string | null,
    public readonly description: string,
    public readonly amount: string,
    public readonly isCleared: boolean,
    public readonly journalEntryUuid: string | null,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly createdBy: bigint | null,
    public readonly updatedBy: bigint | null,
    public readonly deletedAt: Date | null,
  ) {}
}

export interface CreateBankReconciliationLineProps {
  lineType: BankReconciliationLineType;
  referenceUuid?: string | null;
  description: string;
  amount: string;
  isCleared?: boolean;
  journalEntryUuid?: string | null;
  createdBy?: bigint | null;
}
