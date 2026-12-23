import { z } from "zod";
import { CreditNoteReason, CreditNoteStatus } from "../../../business/sales-types";

export const creditNoteLineResponseSchema = z.object({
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

export const creditNoteResponseSchema = z.object({
  uuid: z.string().uuid(),
  companyUuid: z.string().uuid(),
  creditNoteNumber: z.string(),
  currencyUuid: z.string().uuid(),
  postingDate: z.string(),
  reason: z.nativeEnum(CreditNoteReason),
  salesReturnUuid: z.string().uuid().nullable(),
  subtotalAmount: z.string(),
  taxAmount: z.string(),
  totalAmount: z.string(),
  status: z.nativeEnum(CreditNoteStatus),
  journalEntryUuid: z.string().uuid().nullable(),
  appliedAt: z.date().nullable(),
  notes: z.string().nullable(),
  lines: z.array(creditNoteLineResponseSchema),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type CreditNoteResponse = z.infer<typeof creditNoteResponseSchema>;

interface CreditNoteLineLike {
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

interface CreditNoteLike {
  uuid: string;
  companyUuid: string;
  creditNoteNumber: string;
  currencyUuid: string;
  postingDate: Date;
  reason: CreditNoteReason;
  salesReturnUuid: string | null;
  subtotalAmount: string;
  taxAmount: string;
  totalAmount: string;
  status: CreditNoteStatus;
  journalEntryUuid: string | null;
  appliedAt: Date | null;
  notes: string | null;
  lines: CreditNoteLineLike[];
  createdAt: Date;
  updatedAt: Date;
}

const isoDate = (date: Date) => date.toISOString().slice(0, 10);

/** Omits internal `id`/`tenantId`/`customerId`/`invoiceId`/`invoiceLineId`/audit fields (PK-003). */
export function toCreditNoteResponse(creditNote: CreditNoteLike): CreditNoteResponse {
  return {
    uuid: creditNote.uuid,
    companyUuid: creditNote.companyUuid,
    creditNoteNumber: creditNote.creditNoteNumber,
    currencyUuid: creditNote.currencyUuid,
    postingDate: isoDate(creditNote.postingDate),
    reason: creditNote.reason,
    salesReturnUuid: creditNote.salesReturnUuid,
    subtotalAmount: creditNote.subtotalAmount,
    taxAmount: creditNote.taxAmount,
    totalAmount: creditNote.totalAmount,
    status: creditNote.status,
    journalEntryUuid: creditNote.journalEntryUuid,
    appliedAt: creditNote.appliedAt,
    notes: creditNote.notes,
    lines: creditNote.lines.map((line) => ({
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
    createdAt: creditNote.createdAt,
    updatedAt: creditNote.updatedAt,
  };
}
