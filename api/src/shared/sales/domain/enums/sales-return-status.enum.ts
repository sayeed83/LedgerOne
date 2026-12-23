/** Mirrors 00_BUSINESS_RULES.md Ch.52.5 Sales Return lifecycle and `sales.prisma` `SalesReturnStatus` (ADR-015). */
export enum SalesReturnStatus {
  Requested = "REQUESTED",
  Approved = "APPROVED",
  Received = "RECEIVED",
  Inspected = "INSPECTED",
  Completed = "COMPLETED",
}
