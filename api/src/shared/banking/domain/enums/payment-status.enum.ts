/** Payment Voucher lifecycle statuses (00_BUSINESS_RULES.md Ch.63.5, ADR-026). */
export enum PaymentStatus {
  Draft = "DRAFT",
  PendingApproval = "PENDING_APPROVAL",
  Approved = "APPROVED",
  Rejected = "REJECTED",
  Posted = "POSTED",
}
