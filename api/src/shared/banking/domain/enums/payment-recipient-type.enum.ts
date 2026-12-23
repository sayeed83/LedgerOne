/** Recipient classification for outgoing Payments (00_BUSINESS_RULES.md Ch.63.3, ADR-026). */
export enum PaymentRecipientType {
  Vendor = "VENDOR",
  Employee = "EMPLOYEE",
  Other = "OTHER",
}
