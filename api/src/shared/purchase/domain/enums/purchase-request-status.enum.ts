/** Mirrors 00_BUSINESS_RULES.md Ch.55.5 Purchase Request lifecycle and `purchase.prisma` `PurchaseRequestStatus` (ADR-018). */
export enum PurchaseRequestStatus {
  Draft = "DRAFT",
  PendingApproval = "PENDING_APPROVAL",
  Approved = "APPROVED",
  Rejected = "REJECTED",
  Converted = "CONVERTED",
}
