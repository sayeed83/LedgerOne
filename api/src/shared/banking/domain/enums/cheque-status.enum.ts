/** Cheque lifecycle statuses (00_BUSINESS_RULES.md Ch.65.5, ADR-028). */
export enum ChequeStatus {
  Issued = "ISSUED",
  Cleared = "CLEARED",
  Bounced = "BOUNCED",
  Cancelled = "CANCELLED",
}
