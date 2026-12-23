/** Debit Note reason codes (00_BUSINESS_RULES.md Ch.59.3, §59.12, ADR-022). */
export enum DebitNoteReason {
  PurchaseReturn = "PURCHASE_RETURN",
  PriceCorrection = "PRICE_CORRECTION",
  ShortageClaim = "SHORTAGE_CLAIM",
}
