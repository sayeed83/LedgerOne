/** Leave request lifecycle (00_BUSINESS_RULES.md Ch.77.5, ADR-038). */
export enum LeaveStatus {
  Requested = "REQUESTED",
  Approved = "APPROVED",
  Rejected = "REJECTED",
  Taken = "TAKEN",
}
