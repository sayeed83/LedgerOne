import { z } from "zod";
import { BankReconciliationLineType, BankReconciliationStatus } from "../../../business/banking-types";

export const bankReconciliationLineResponseSchema = z.object({
  uuid: z.string().uuid(),
  lineType: z.nativeEnum(BankReconciliationLineType),
  referenceUuid: z.string().uuid().nullable(),
  description: z.string(),
  amount: z.string(),
  isCleared: z.boolean(),
  journalEntryUuid: z.string().uuid().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const bankReconciliationResponseSchema = z.object({
  uuid: z.string().uuid(),
  companyUuid: z.string().uuid(),
  fiscalPeriodUuid: z.string().uuid().nullable(),
  statementDate: z.string(),
  statementEndingBalance: z.string(),
  systemBalance: z.string(),
  adjustedSystemBalance: z.string(),
  timingDifferenceTotal: z.string(),
  differenceAmount: z.string(),
  status: z.nativeEnum(BankReconciliationStatus),
  preparedByUserUuid: z.string().uuid(),
  approvedByUserUuid: z.string().uuid().nullable(),
  matchedAt: z.date().nullable(),
  completedAt: z.date().nullable(),
  notes: z.string().nullable(),
  lines: z.array(bankReconciliationLineResponseSchema),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type BankReconciliationResponse = z.infer<typeof bankReconciliationResponseSchema>;

interface ReconciliationLineLike {
  uuid: string;
  lineType: BankReconciliationLineType;
  referenceUuid: string | null;
  description: string;
  amount: string;
  isCleared: boolean;
  journalEntryUuid: string | null;
  createdAt: Date;
  updatedAt: Date;
}

interface ReconciliationLike {
  uuid: string;
  companyUuid: string;
  fiscalPeriodUuid: string | null;
  statementDate: Date;
  statementEndingBalance: string;
  systemBalance: string;
  adjustedSystemBalance: string;
  timingDifferenceTotal: string;
  differenceAmount: string;
  status: BankReconciliationStatus;
  preparedByUserUuid: string;
  approvedByUserUuid: string | null;
  matchedAt: Date | null;
  completedAt: Date | null;
  notes: string | null;
  lines: ReconciliationLineLike[];
  createdAt: Date;
  updatedAt: Date;
}

const isoDate = (date: Date) => date.toISOString().slice(0, 10);

/** Omits internal `id`/`tenantId`/`bankAccountId`/audit fields (PK-003). */
export function toBankReconciliationResponse(rec: ReconciliationLike): BankReconciliationResponse {
  return {
    uuid: rec.uuid,
    companyUuid: rec.companyUuid,
    fiscalPeriodUuid: rec.fiscalPeriodUuid,
    statementDate: isoDate(rec.statementDate),
    statementEndingBalance: rec.statementEndingBalance,
    systemBalance: rec.systemBalance,
    adjustedSystemBalance: rec.adjustedSystemBalance,
    timingDifferenceTotal: rec.timingDifferenceTotal,
    differenceAmount: rec.differenceAmount,
    status: rec.status,
    preparedByUserUuid: rec.preparedByUserUuid,
    approvedByUserUuid: rec.approvedByUserUuid,
    matchedAt: rec.matchedAt,
    completedAt: rec.completedAt,
    notes: rec.notes,
    lines: rec.lines.map((l) => ({
      uuid: l.uuid,
      lineType: l.lineType,
      referenceUuid: l.referenceUuid,
      description: l.description,
      amount: l.amount,
      isCleared: l.isCleared,
      journalEntryUuid: l.journalEntryUuid,
      createdAt: l.createdAt,
      updatedAt: l.updatedAt,
    })),
    createdAt: rec.createdAt,
    updatedAt: rec.updatedAt,
  };
}
