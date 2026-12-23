/** Mirrors 00_BUSINESS_RULES.md Ch.48.5 Sales Order lifecycle and `sales.prisma` `SalesOrderStatus` (ADR-011). */
export enum SalesOrderStatus {
  Draft = "DRAFT",
  Confirmed = "CONFIRMED",
  PartiallyDelivered = "PARTIALLY_DELIVERED",
  Delivered = "DELIVERED",
  Invoiced = "INVOICED",
  Closed = "CLOSED",
  Cancelled = "CANCELLED",
}
