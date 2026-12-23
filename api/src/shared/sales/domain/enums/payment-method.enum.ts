/** Mirrors 00_BUSINESS_RULES.md Ch.53.3 payment methods and `sales.prisma` `PaymentMethod` (ADR-016). */
export enum PaymentMethod {
  Cash = "CASH",
  BankTransfer = "BANK_TRANSFER",
  Cheque = "CHEQUE",
  Card = "CARD",
  Other = "OTHER",
}
