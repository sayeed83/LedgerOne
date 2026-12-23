// Mirrors api/src/shared/purchase/presentation/dto/ for Chapter 59 — Debit Note (ADR-022).

export enum DebitNoteStatus {
  Draft = "DRAFT",
  Posted = "POSTED",
  Applied = "APPLIED",
}

export enum DebitNoteReason {
  PurchaseReturn = "PURCHASE_RETURN",
  PriceCorrection = "PRICE_CORRECTION",
  ShortageClaim = "SHORTAGE_CLAIM",
}

export interface DebitNoteLineResponseDto {
  uuid: string;
  productUuid: string;
  quantity: string;
  unitPrice: string;
  lineSubtotal: string;
  taxRate: string;
  taxAmount: string;
  lineTotal: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DebitNoteResponseDto {
  uuid: string;
  companyUuid: string;
  debitNoteNumber: string;
  currencyUuid: string;
  postingDate: string;
  reason: DebitNoteReason;
  purchaseReturnUuid: string | null;
  subtotalAmount: string;
  taxAmount: string;
  totalAmount: string;
  status: DebitNoteStatus;
  journalEntryUuid: string | null;
  appliedAt: string | null;
  notes: string | null;
  lines: DebitNoteLineResponseDto[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateDebitNoteDto {
  purchaseInvoiceUuid: string;
  purchaseReturnUuid?: string | null;
  debitNoteNumber: string;
  postingDate: string;
  reason: DebitNoteReason;
  notes?: string | null;
  lines: {
    purchaseInvoiceLineUuid?: string | null;
    productUuid?: string;
    quantity: string;
    unitPrice?: string;
    taxRate?: string;
    description?: string | null;
  }[];
}

export interface PostDebitNoteDto {
  payableAccountUuid: string;
  inventoryOrExpenseAccountUuid: string;
  taxInputAccountUuid?: string | null;
}
