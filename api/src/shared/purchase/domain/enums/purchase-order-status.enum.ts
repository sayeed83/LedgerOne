/** Mirrors 00_BUSINESS_RULES.md Ch.56.5 Purchase Order lifecycle and `purchase.prisma` `PurchaseOrderStatus` (ADR-019). */
export enum PurchaseOrderStatus {
  Draft = "DRAFT",
  Confirmed = "CONFIRMED",
  PartiallyReceived = "PARTIALLY_RECEIVED",
  Received = "RECEIVED",
  Invoiced = "INVOICED",
  Closed = "CLOSED",
  Cancelled = "CANCELLED",
}
