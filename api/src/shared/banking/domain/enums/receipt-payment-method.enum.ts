/** Payment method for Receipts (00_BUSINESS_RULES.md Ch.62.6, ADR-025). */
export enum ReceiptPaymentMethod {
  Cash = "CASH",
  BankTransfer = "BANK_TRANSFER",
  Cheque = "CHEQUE",
  Card = "CARD",
  Other = "OTHER",
}
