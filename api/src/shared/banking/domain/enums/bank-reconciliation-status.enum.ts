/** Bank Reconciliation lifecycle statuses (00_BUSINESS_RULES.md Ch.64.5, ADR-027). */
export enum BankReconciliationStatus {
  InProgress = "IN_PROGRESS",
  Matched = "MATCHED",
  Completed = "COMPLETED",
}
