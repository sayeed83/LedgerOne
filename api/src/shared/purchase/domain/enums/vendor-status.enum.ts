/** Mirrors 00_BUSINESS_RULES.md Ch.54.5 Vendor lifecycle and `purchase.prisma` `VendorStatus` (ADR-017). */
export enum VendorStatus {
  Prospect = "PROSPECT",
  Active = "ACTIVE",
  OnHold = "ON_HOLD",
  Inactive = "INACTIVE",
}
