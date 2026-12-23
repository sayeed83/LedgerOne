// Mirrors api/src/shared/sales/presentation/dto/ for Chapter 47 — Quotation (ADR-010).

export enum QuotationStatus {
  Draft = "DRAFT",
  Sent = "SENT",
  Accepted = "ACCEPTED",
  Rejected = "REJECTED",
  Expired = "EXPIRED",
  Converted = "CONVERTED",
}

export interface QuotationLineResponseDto {
  uuid: string;
  productUuid: string;
  priceListUuid: string | null;
  quantity: string;
  unitPrice: string;
  isManualPrice: boolean;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface QuotationResponseDto {
  uuid: string;
  companyUuid: string;
  quotationNumber: string;
  currencyUuid: string;
  quotationDate: string;
  validUntil: string;
  status: QuotationStatus;
  revisionNumber: number;
  notes: string | null;
  lines: QuotationLineResponseDto[];
  createdAt: string;
  updatedAt: string;
}

export interface QuotationLineRequestDto {
  productUuid: string;
  quantity: string;
  priceListUuid?: string | null;
  unitPrice?: string;
  isManualPrice?: boolean;
  description?: string | null;
}

export interface CreateQuotationRequestDto {
  companyUuid: string;
  customerUuid: string;
  quotationNumber: string;
  currencyUuid: string;
  quotationDate: string;
  validUntil: string;
  previousQuotationUuid?: string | null;
  notes?: string | null;
  lines: QuotationLineRequestDto[];
}

export interface UpdateQuotationRequestDto {
  currencyUuid?: string;
  quotationDate?: string;
  validUntil?: string;
  notes?: string | null;
  lines?: QuotationLineRequestDto[];
}
