/** Mirrors 00_BUSINESS_RULES.md Ch.47.5 Quotation lifecycle and `sales.prisma` `QuotationStatus` (ADR-010). */
export enum QuotationStatus {
  Draft = "DRAFT",
  Sent = "SENT",
  Accepted = "ACCEPTED",
  Rejected = "REJECTED",
  Expired = "EXPIRED",
  Converted = "CONVERTED",
}
