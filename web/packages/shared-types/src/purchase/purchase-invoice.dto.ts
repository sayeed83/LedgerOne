// Mirrors api/src/shared/purchase/presentation/dto/ for Chapter 58 — Purchase Invoice (ADR-021).

export enum PurchaseInvoiceStatus {
  Draft = "DRAFT",
  Matched = "MATCHED",
  Discrepancy = "DISCREPANCY",
  Posted = "POSTED",
  PartiallyPaid = "PARTIALLY_PAID",
  Paid = "PAID",
}

export enum ItcEligibility {
  Eligible = "ELIGIBLE",
  Partial = "PARTIAL",
  Ineligible = "INELIGIBLE",
}

export interface PurchaseInvoiceLineResponseDto {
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

export interface PurchaseInvoiceResponseDto {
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
  debitedAmount: string;
  status: PurchaseInvoiceStatus;
  discrepancyNotes: string | null;
  journalEntryUuid: string | null;
  isReverseCharge: boolean;
  itcEligibility: ItcEligibility;
  itcEligiblePercent: string;
  creditableTaxAmount: string;
  taxInvoiceDocumentRef: string | null;
  isTaxDocumentCompliant: boolean;
  notes: string | null;
  lines: PurchaseInvoiceLineResponseDto[];
  createdAt: string;
  updatedAt: string;
}

export interface CreatePurchaseInvoiceDto {
  purchaseOrderUuid: string;
  goodsReceiptUuid?: string | null;
  invoiceNumber: string;
  postingDate: string;
  dueDate?: string | null;
  isReverseCharge?: boolean;
  itcEligibility?: ItcEligibility;
  itcEligiblePercent?: string;
  taxInvoiceDocumentRef?: string | null;
  isTaxDocumentCompliant?: boolean;
  notes?: string | null;
  lines: {
    purchaseOrderLineUuid: string;
    quantity: string;
    unitPrice: string;
    taxRate?: string;
    description?: string | null;
  }[];
}

export interface PostPurchaseInvoiceDto {
  inventoryOrExpenseAccountUuid: string;
  payableAccountUuid: string;
  taxInputAccountUuid?: string | null;
  taxPayableAccountUuid?: string | null;
}
