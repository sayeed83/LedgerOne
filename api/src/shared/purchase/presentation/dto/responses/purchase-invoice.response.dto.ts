import { z } from "zod";
import { ItcEligibility, PurchaseInvoiceStatus } from "../../../business/purchase-types";

export const purchaseInvoiceLineResponseSchema = z.object({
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

export const purchaseInvoiceResponseSchema = z.object({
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
  debitedAmount: z.string(),
  isReverseCharge: z.boolean(),
  itcEligibility: z.nativeEnum(ItcEligibility),
  itcEligiblePercent: z.string(),
  creditableTaxAmount: z.string(),
  taxInvoiceDocumentRef: z.string().nullable(),
  isTaxDocumentCompliant: z.boolean(),
  status: z.nativeEnum(PurchaseInvoiceStatus),
  discrepancyNotes: z.string().nullable(),
  journalEntryUuid: z.string().uuid().nullable(),
  notes: z.string().nullable(),
  lines: z.array(purchaseInvoiceLineResponseSchema),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type PurchaseInvoiceResponse = z.infer<typeof purchaseInvoiceResponseSchema>;

interface LineLike {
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
  debitedAmount: string;
  isReverseCharge: boolean;
  itcEligibility: ItcEligibility;
  itcEligiblePercent: string;
  creditableTaxAmount: string;
  taxInvoiceDocumentRef: string | null;
  isTaxDocumentCompliant: boolean;
  status: PurchaseInvoiceStatus;
  discrepancyNotes: string | null;
  journalEntryUuid: string | null;
  notes: string | null;
  lines: LineLike[];
  createdAt: Date;
  updatedAt: Date;
}

const isoDate = (date: Date) => date.toISOString().slice(0, 10);

/** Omits internal `id`/`tenantId`/`vendorId`/`purchaseOrderId`/`goodsReceiptId`/audit fields (PK-003). */
export function toPurchaseInvoiceResponse(inv: InvoiceLike): PurchaseInvoiceResponse {
  return {
    uuid: inv.uuid,
    companyUuid: inv.companyUuid,
    invoiceNumber: inv.invoiceNumber,
    currencyUuid: inv.currencyUuid,
    postingDate: isoDate(inv.postingDate),
    dueDate: isoDate(inv.dueDate),
    subtotalAmount: inv.subtotalAmount,
    taxAmount: inv.taxAmount,
    totalAmount: inv.totalAmount,
    paidAmount: inv.paidAmount,
    debitedAmount: inv.debitedAmount,
    isReverseCharge: inv.isReverseCharge,
    itcEligibility: inv.itcEligibility,
    itcEligiblePercent: inv.itcEligiblePercent,
    creditableTaxAmount: inv.creditableTaxAmount,
    taxInvoiceDocumentRef: inv.taxInvoiceDocumentRef,
    isTaxDocumentCompliant: inv.isTaxDocumentCompliant,
    status: inv.status,
    discrepancyNotes: inv.discrepancyNotes,
    journalEntryUuid: inv.journalEntryUuid,
    notes: inv.notes,
    lines: inv.lines.map((l) => ({
      uuid: l.uuid,
      productUuid: l.productUuid,
      quantity: l.quantity,
      unitPrice: l.unitPrice,
      lineSubtotal: l.lineSubtotal,
      taxRate: l.taxRate,
      taxAmount: l.taxAmount,
      lineTotal: l.lineTotal,
      description: l.description,
      createdAt: l.createdAt,
      updatedAt: l.updatedAt,
    })),
    createdAt: inv.createdAt,
    updatedAt: inv.updatedAt,
  };
}
