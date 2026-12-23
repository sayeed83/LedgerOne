/** Mirrors 00_BUSINESS_RULES.md Ch.57.5 Goods Receipt lifecycle and `purchase.prisma` `GoodsReceiptStatus` (ADR-020). */
export enum GoodsReceiptStatus {
  Received = "RECEIVED",
  Inspected = "INSPECTED",
  Accepted = "ACCEPTED",
  Rejected = "REJECTED",
}
