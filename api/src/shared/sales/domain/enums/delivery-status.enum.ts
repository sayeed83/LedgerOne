/** Mirrors 00_BUSINESS_RULES.md Ch.49.5 Delivery lifecycle and `sales.prisma` `DeliveryStatus` (ADR-012). */
export enum DeliveryStatus {
  Prepared = "PREPARED",
  Dispatched = "DISPATCHED",
  Delivered = "DELIVERED",
}
