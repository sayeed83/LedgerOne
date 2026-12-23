/** Mirrors 00_BUSINESS_RULES.md Ch.51.3 / §51.12 / §51.19 Credit Note reasons and `sales.prisma` `CreditNoteReason` (ADR-014). */
export enum CreditNoteReason {
  SalesReturn = "SALES_RETURN",
  PriceCorrection = "PRICE_CORRECTION",
  Goodwill = "GOODWILL",
}
