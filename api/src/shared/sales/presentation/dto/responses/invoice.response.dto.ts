import { z } from "zod";
import { InvoiceStatus } from "../../../business/sales-types";

export const invoiceLineResponseSchema = z.object({
  uuid: z.string().uuid(),
  productUuid: z.string().uuid(),
  quantity: z.string(),
  unitPrice: z.string(),
  lineSubtotal: z.string(),
  taxRate: z.string(),
  taxAmount: z.string(),
  lineTotal: z.string(),
  description: z.string().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const invoiceResponseSchema = z.object({
  uuid: z.string().uuid(),
  companyUuid: z.string().uuid(),
  invoiceNumber: z.string(),
  currencyUuid: z.string().uuid(),
  postingDate: z.string(),
  dueDate: z.string(),
  subtotalAmount: z.string(),
  taxAmount: z.string(),
  totalAmount: z.string(),
  paidAmount: z.string(),
  creditedAmount: z.string(),
  status: z.nativeEnum(InvoiceStatus),
  journalEntryUuid: z.string().uuid().nullable(),
  notes: z.string().nullable(),
  lines: z.array(invoiceLineResponseSchema),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type InvoiceResponse = z.infer<typeof invoiceResponseSchema>;

interface InvoiceLineLike {
  uuid: string;
  productUuid: string;
  quantity: string;
  unitPrice: string;
  lineSubtotal: string;
  taxRate: string;
  taxAmount: string;
  lineTotal: string;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
}

interface InvoiceLike {
  uuid: string;
  companyUuid: string;
  invoiceNumber: string;
  currencyUuid: string;
  postingDate: Date;
  dueDate: Date;
  subtotalAmount: string;
  taxAmount: string;
  totalAmount: string;
  paidAmount: string;
  creditedAmount: string;
  status: InvoiceStatus;
  journalEntryUuid: string | null;
  notes: string | null;
  lines: InvoiceLineLike[];
  createdAt: Date;
  updatedAt: Date;
}

const isoDate = (date: Date) => date.toISOString().slice(0, 10);

/** Omits internal `id`/`tenantId`/`customerId`/`salesOrderId`/`deliveryId`/audit fields (PK-003). */
export function toInvoiceResponse(invoice: InvoiceLike): InvoiceResponse {
  return {
    uuid: invoice.uuid,
    companyUuid: invoice.companyUuid,
    invoiceNumber: invoice.invoiceNumber,
    currencyUuid: invoice.currencyUuid,
    postingDate: isoDate(invoice.postingDate),
    dueDate: isoDate(invoice.dueDate),
    subtotalAmount: invoice.subtotalAmount,
    taxAmount: invoice.taxAmount,
    totalAmount: invoice.totalAmount,
    paidAmount: invoice.paidAmount,
    creditedAmount: invoice.creditedAmount,
    status: invoice.status,
    journalEntryUuid: invoice.journalEntryUuid,
    notes: invoice.notes,
    lines: invoice.lines.map((line) => ({
      uuid: line.uuid,
      productUuid: line.productUuid,
      quantity: line.quantity,
      unitPrice: line.unitPrice,
      lineSubtotal: line.lineSubtotal,
      taxRate: line.taxRate,
      taxAmount: line.taxAmount,
      lineTotal: line.lineTotal,
      description: line.description,
      createdAt: line.createdAt,
      updatedAt: line.updatedAt,
    })),
    createdAt: invoice.createdAt,
    updatedAt: invoice.updatedAt,
  };
}
