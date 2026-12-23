import { ItcEligibility } from "../enums/itc-eligibility.enum";
import { PurchaseInvoiceStatus } from "../enums/purchase-invoice-status.enum";
import { PurchaseInvoiceLine } from "./purchase-invoice-line.entity";

/** Domain entity for a Purchase Invoice (00_BUSINESS_RULES.md Ch.58, Ch.69, Ch.70, ADR-021/ADR-030/ADR-031). */
export class PurchaseInvoice {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly companyUuid: string,
    public readonly vendorId: bigint,
    public readonly purchaseOrderId: bigint,
    public readonly goodsReceiptId: bigint | null,
    public readonly invoiceNumber: string,
    public readonly currencyUuid: string,
    public readonly postingDate: Date,
    public readonly dueDate: Date,
    public readonly subtotalAmount: string,
    public readonly taxAmount: string,
    public readonly totalAmount: string,
    public readonly paidAmount: string,
    public readonly debitedAmount: string,
    public readonly status: PurchaseInvoiceStatus,
    public readonly discrepancyNotes: string | null,
    public readonly journalEntryUuid: string | null,
    public readonly notes: string | null,
    public readonly lines: PurchaseInvoiceLine[],
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly createdBy: bigint | null,
    public readonly updatedBy: bigint | null,
    public readonly deletedAt: Date | null,
    public readonly isReverseCharge: boolean = false,
    public readonly itcEligibility: ItcEligibility = ItcEligibility.Eligible,
    public readonly itcEligiblePercent: string = "100.0000",
    public readonly creditableTaxAmount: string = taxAmount,
    public readonly taxInvoiceDocumentRef: string | null = null,
    public readonly isTaxDocumentCompliant: boolean = true,
  ) {}
}

export interface CreatePurchaseInvoiceProps {
  companyUuid: string;
  vendorId: bigint;
  purchaseOrderId: bigint;
  goodsReceiptId?: bigint | null;
  invoiceNumber: string;
  currencyUuid: string;
  postingDate: Date;
  dueDate: Date;
  subtotalAmount: string;
  taxAmount: string;
  totalAmount: string;
  isReverseCharge?: boolean;
  itcEligibility?: ItcEligibility;
  itcEligiblePercent?: string;
  creditableTaxAmount?: string;
  taxInvoiceDocumentRef?: string | null;
  isTaxDocumentCompliant?: boolean;
  notes?: string | null;
  createdBy?: bigint | null;
}

export interface UpdatePurchaseInvoiceProps {
  status?: PurchaseInvoiceStatus;
  discrepancyNotes?: string | null;
  journalEntryUuid?: string | null;
  paidAmount?: string;
  debitedAmount?: string;
  updatedBy?: bigint | null;
}
