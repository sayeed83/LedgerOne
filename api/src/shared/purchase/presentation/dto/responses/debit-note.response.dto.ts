import { z } from "zod";
import { DebitNoteReason, DebitNoteStatus } from "../../../business/purchase-types";

export const debitNoteLineResponseSchema = z.object({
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

export const debitNoteResponseSchema = z.object({
  uuid: z.string().uuid(),
  companyUuid: z.string().uuid(),
  debitNoteNumber: z.string(),
  currencyUuid: z.string().uuid(),
  postingDate: z.string(),
  reason: z.nativeEnum(DebitNoteReason),
  purchaseReturnUuid: z.string().uuid().nullable(),
  subtotalAmount: z.string(),
  taxAmount: z.string(),
  totalAmount: z.string(),
  status: z.nativeEnum(DebitNoteStatus),
  journalEntryUuid: z.string().uuid().nullable(),
  appliedAt: z.date().nullable(),
  notes: z.string().nullable(),
  lines: z.array(debitNoteLineResponseSchema),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type DebitNoteResponse = z.infer<typeof debitNoteResponseSchema>;

interface DebitNoteLineLike {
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

interface DebitNoteLike {
  uuid: string;
  companyUuid: string;
  debitNoteNumber: string;
  currencyUuid: string;
  postingDate: Date;
  reason: DebitNoteReason;
  purchaseReturnUuid: string | null;
  subtotalAmount: string;
  taxAmount: string;
  totalAmount: string;
  status: DebitNoteStatus;
  journalEntryUuid: string | null;
  appliedAt: Date | null;
  notes: string | null;
  lines: DebitNoteLineLike[];
  createdAt: Date;
  updatedAt: Date;
}

const isoDate = (date: Date) => date.toISOString().slice(0, 10);

/** Omits internal `id`/`tenantId`/`vendorId`/`purchaseInvoiceId`/`purchaseInvoiceLineId`/audit fields (PK-003). */
export function toDebitNoteResponse(debitNote: DebitNoteLike): DebitNoteResponse {
  return {
    uuid: debitNote.uuid,
    companyUuid: debitNote.companyUuid,
    debitNoteNumber: debitNote.debitNoteNumber,
    currencyUuid: debitNote.currencyUuid,
    postingDate: isoDate(debitNote.postingDate),
    reason: debitNote.reason,
    purchaseReturnUuid: debitNote.purchaseReturnUuid,
    subtotalAmount: debitNote.subtotalAmount,
    taxAmount: debitNote.taxAmount,
    totalAmount: debitNote.totalAmount,
    status: debitNote.status,
    journalEntryUuid: debitNote.journalEntryUuid,
    appliedAt: debitNote.appliedAt,
    notes: debitNote.notes,
    lines: debitNote.lines.map((line) => ({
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
    createdAt: debitNote.createdAt,
    updatedAt: debitNote.updatedAt,
  };
}
