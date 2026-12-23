/** Line classification on a Bank Reconciliation (Ch.64.3, §64.11–§64.12, ADR-027). */
export enum BankReconciliationLineType {
  Receipt = "RECEIPT",
  Payment = "PAYMENT",
  BankFee = "BANK_FEE",
  Interest = "INTEREST",
  TimingDifference = "TIMING_DIFFERENCE",
  Adjustment = "ADJUSTMENT",
}
