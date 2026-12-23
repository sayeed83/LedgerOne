// Mirrors api/src/shared/sales/presentation/dto/ for Chapter 50 — Invoice (ADR-013).

export enum InvoiceStatus {
  Draft = "DRAFT",
  Posted = "POSTED",
  PartiallyPaid = "PARTIALLY_PAID",
  Paid = "PAID",
  Cancelled = "CANCELLED",
}

export interface InvoiceLineResponseDto {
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

export interface InvoiceResponseDto {
  uuid: string;
  companyUuid: string;
  invoiceNumber: string;
  currencyUuid: string;
  postingDate: string;
  dueDate: string;
  subtotalAmount: string;
  taxAmount: string;
  totalAmount: string;
  paidAmount: string;
  creditedAmount: string;
  status: InvoiceStatus;
  journalEntryUuid: string | null;
  notes: string | null;
  lines: InvoiceLineResponseDto[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateInvoiceRequestDto {
  salesOrderUuid: string;
  deliveryUuid?: string | null;
  invoiceNumber: string;
  postingDate: string;
  dueDate?: string | null;
  notes?: string | null;
  lines: {
    salesOrderLineUuid: string;
    quantity: string;
    taxRate?: string;
    description?: string | null;
  }[];
}

export interface PostInvoiceRequestDto {
  receivableAccountUuid: string;
  revenueAccountUuid: string;
  taxPayableAccountUuid?: string | null;
  allowCreditOverride?: boolean;
}
