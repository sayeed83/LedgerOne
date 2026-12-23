// Mirrors api/src/shared/banking/presentation/dto/ for Chapter 62 — Receipts (ADR-025).

export enum ReceiptStatus {
  Draft = "DRAFT",
  Posted = "POSTED",
}

export enum ReceiptSourceType {
  Customer = "CUSTOMER",
  Other = "OTHER",
}

export enum ReceiptPaymentMethod {
  Cash = "CASH",
  BankTransfer = "BANK_TRANSFER",
  Cheque = "CHEQUE",
  Card = "CARD",
  Other = "OTHER",
}

export interface ReceiptAllocationResponseDto {
  uuid: string;
  invoiceUuid: string;
  allocatedAmount: string;
  createdAt: string;
  updatedAt: string;
}

export interface ReceiptResponseDto {
  uuid: string;
  companyUuid: string;
  receiptNumber: string;
  receiptDate: string;
  currencyUuid: string;
  sourceType: ReceiptSourceType;
  customerUuid: string | null;
  counterAccountUuid: string;
  collectionUuid: string | null;
  paymentMethod: ReceiptPaymentMethod;
  amount: string;
  referenceNumber: string | null;
  notes: string | null;
  status: ReceiptStatus;
  journalEntryUuid: string | null;
  postedAt: string | null;
  reconciledAt: string | null;
  allocations: ReceiptAllocationResponseDto[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateReceiptDto {
  bankAccountUuid: string;
  receiptNumber: string;
  receiptDate: string;
  sourceType: ReceiptSourceType;
  customerUuid?: string | null;
  counterAccountUuid: string;
  collectionUuid?: string | null;
  paymentMethod: ReceiptPaymentMethod;
  amount: string;
  referenceNumber?: string | null;
  notes?: string | null;
  allocations?: {
    invoiceUuid: string;
    allocatedAmount: string;
  }[];
}
