/** Mirrors 00_BUSINESS_RULES.md Ch.50.5 Sales Invoice lifecycle and `sales.prisma` `InvoiceStatus` (ADR-013). */
export enum InvoiceStatus {
  Draft = "DRAFT",
  Posted = "POSTED",
  PartiallyPaid = "PARTIALLY_PAID",
  Paid = "PAID",
  Cancelled = "CANCELLED",
}
