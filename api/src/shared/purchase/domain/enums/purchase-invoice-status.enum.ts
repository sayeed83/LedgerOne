/** Mirrors 00_BUSINESS_RULES.md Ch.58.5 Purchase Invoice lifecycle and `purchase.prisma` `PurchaseInvoiceStatus` (ADR-021). */
export enum PurchaseInvoiceStatus {
  Draft = "DRAFT",
  Matched = "MATCHED",
  Discrepancy = "DISCREPANCY",
  Posted = "POSTED",
  PartiallyPaid = "PARTIALLY_PAID",
  Paid = "PAID",
}
