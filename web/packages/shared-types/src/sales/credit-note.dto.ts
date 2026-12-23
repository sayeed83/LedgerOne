// Mirrors api/src/shared/sales/presentation/dto/ for Chapter 51 — Credit Note (ADR-014).

export enum CreditNoteStatus {
  Draft = "DRAFT",
  Posted = "POSTED",
  Applied = "APPLIED",
}

export enum CreditNoteReason {
  SalesReturn = "SALES_RETURN",
  PriceCorrection = "PRICE_CORRECTION",
  Goodwill = "GOODWILL",
}

export interface CreditNoteLineResponseDto {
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

export interface CreditNoteResponseDto {
  uuid: string;
  companyUuid: string;
  creditNoteNumber: string;
  currencyUuid: string;
  postingDate: string;
  reason: CreditNoteReason;
  salesReturnUuid: string | null;
  subtotalAmount: string;
  taxAmount: string;
  totalAmount: string;
  status: CreditNoteStatus;
  journalEntryUuid: string | null;
  appliedAt: string | null;
  notes: string | null;
  lines: CreditNoteLineResponseDto[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateCreditNoteRequestDto {
  invoiceUuid: string;
  salesReturnUuid?: string | null;
  creditNoteNumber: string;
  postingDate: string;
  reason: CreditNoteReason;
  notes?: string | null;
  lines: {
    invoiceLineUuid?: string | null;
    productUuid?: string;
    quantity: string;
    unitPrice?: string;
    taxRate?: string;
    description?: string | null;
  }[];
}

export interface PostCreditNoteRequestDto {
  receivableAccountUuid: string;
  revenueAccountUuid: string;
  taxPayableAccountUuid?: string | null;
}
