import { InvoiceStatus } from "../enums/invoice-status.enum";
import { InvoiceLine } from "./invoice-line.entity";

/** Domain entity for a Sales Invoice (00_BUSINESS_RULES.md Ch.50, ADR-013). */
export class Invoice {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly companyUuid: string,
    public readonly customerId: bigint,
    public readonly salesOrderId: bigint,
    public readonly deliveryId: bigint | null,
    public readonly invoiceNumber: string,
    public readonly currencyUuid: string,
    public readonly postingDate: Date,
    public readonly dueDate: Date,
    public readonly subtotalAmount: string,
    public readonly taxAmount: string,
    public readonly totalAmount: string,
    public readonly paidAmount: string,
    public readonly creditedAmount: string,
    public readonly status: InvoiceStatus,
    public readonly journalEntryUuid: string | null,
    public readonly notes: string | null,
    public readonly lines: InvoiceLine[],
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly createdBy: bigint | null,
    public readonly updatedBy: bigint | null,
    public readonly deletedAt: Date | null,
  ) {}
}

export interface CreateInvoiceProps {
  companyUuid: string;
  customerId: bigint;
  salesOrderId: bigint;
  deliveryId?: bigint | null;
  invoiceNumber: string;
  currencyUuid: string;
  postingDate: Date;
  dueDate: Date;
  subtotalAmount: string;
  taxAmount: string;
  totalAmount: string;
  notes?: string | null;
  createdBy?: bigint | null;
}

export interface UpdateInvoiceProps {
  status?: InvoiceStatus;
  journalEntryUuid?: string | null;
  paidAmount?: string;
  creditedAmount?: string;
  updatedBy?: bigint | null;
}
