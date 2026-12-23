import { z } from "zod";
import { ChequeDirection, ChequeStatus } from "../../../business/banking-types";

export const chequeResponseSchema = z.object({
  uuid: z.string().uuid(),
  companyUuid: z.string().uuid(),
  chequeNumber: z.string(),
  direction: z.nativeEnum(ChequeDirection),
  issueDate: z.string(),
  expectedClearDate: z.string().nullable(),
  amount: z.string(),
  status: z.nativeEnum(ChequeStatus),
  clearedAt: z.date().nullable(),
  bouncedAt: z.date().nullable(),
  cancelledAt: z.date().nullable(),
  reversalJournalEntryUuid: z.string().uuid().nullable(),
  reason: z.string().nullable(),
  notes: z.string().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type ChequeResponse = z.infer<typeof chequeResponseSchema>;

interface ChequeLike {
  uuid: string;
  companyUuid: string;
  chequeNumber: string;
  direction: ChequeDirection;
  issueDate: Date;
  expectedClearDate: Date | null;
  amount: string;
  status: ChequeStatus;
  clearedAt: Date | null;
  bouncedAt: Date | null;
  cancelledAt: Date | null;
  reversalJournalEntryUuid: string | null;
  reason: string | null;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const isoDate = (date: Date) => date.toISOString().slice(0, 10);

/** Omits internal `id`/`tenantId`/`bankAccountId`/`receiptId`/`paymentId`/audit fields (PK-003). */
export function toChequeResponse(cheque: ChequeLike): ChequeResponse {
  return {
    uuid: cheque.uuid,
    companyUuid: cheque.companyUuid,
    chequeNumber: cheque.chequeNumber,
    direction: cheque.direction,
    issueDate: isoDate(cheque.issueDate),
    expectedClearDate: cheque.expectedClearDate ? isoDate(cheque.expectedClearDate) : null,
    amount: cheque.amount,
    status: cheque.status,
    clearedAt: cheque.clearedAt,
    bouncedAt: cheque.bouncedAt,
    cancelledAt: cheque.cancelledAt,
    reversalJournalEntryUuid: cheque.reversalJournalEntryUuid,
    reason: cheque.reason,
    notes: cheque.notes,
    createdAt: cheque.createdAt,
    updatedAt: cheque.updatedAt,
  };
}
