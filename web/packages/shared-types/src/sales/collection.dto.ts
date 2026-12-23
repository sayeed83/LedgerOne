// Mirrors api/src/shared/sales/presentation/dto/ for Chapter 53 — Collections (ADR-016).

export enum PaymentMethod {
  Cash = "CASH",
  BankTransfer = "BANK_TRANSFER",
  Cheque = "CHEQUE",
  Card = "CARD",
  Other = "OTHER",
}

export interface CollectionAllocationResponseDto {
  uuid: string;
  allocatedAmount: string;
  allocatedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface CollectionResponseDto {
  uuid: string;
  companyUuid: string;
  collectionNumber: string;
  currencyUuid: string;
  collectionDate: string;
  paymentMethod: PaymentMethod;
  totalAmount: string;
  allocatedAmount: string;
  unallocatedAmount: string;
  referenceNumber: string | null;
  receiptVoucherUuid: string | null;
  journalEntryUuid: string | null;
  notes: string | null;
  allocations: CollectionAllocationResponseDto[];
  createdAt: string;
  updatedAt: string;
}

export interface AllocationInputDto {
  invoiceUuid: string;
  allocatedAmount: string;
}

export interface CreateCollectionRequestDto {
  companyUuid: string;
  customerUuid: string;
  collectionNumber: string;
  currencyUuid: string;
  collectionDate: string;
  paymentMethod: PaymentMethod;
  totalAmount: string;
  referenceNumber?: string | null;
  receiptVoucherUuid?: string | null;
  cashOrBankAccountUuid: string;
  receivableAccountUuid: string;
  notes?: string | null;
  allocations?: AllocationInputDto[];
}

export interface AllocateCollectionRequestDto {
  allocations: AllocationInputDto[];
}

export interface ArAgingItemDto {
  invoiceUuid: string;
  invoiceNumber: string;
  dueDate: string;
  daysOverdue: number;
  bucket: "current" | "days1To30" | "days31To60" | "days61To90" | "days90Plus";
  outstandingAmount: string;
}

export interface ArAgingReportDto {
  asOfDate: string;
  current: string;
  days1To30: string;
  days31To60: string;
  days61To90: string;
  days90Plus: string;
  totalOutstanding: string;
  items: ArAgingItemDto[];
}
