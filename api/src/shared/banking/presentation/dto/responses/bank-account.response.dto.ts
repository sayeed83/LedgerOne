import { z } from "zod";
import { BankAccountStatus, BankAccountType } from "../../../business/banking-types";

export const bankAccountResponseSchema = z.object({
  uuid: z.string().uuid(),
  companyUuid: z.string().uuid(),
  accountUuid: z.string().uuid(),
  currencyUuid: z.string().uuid(),
  accountName: z.string(),
  bankName: z.string(),
  accountType: z.nativeEnum(BankAccountType),
  /** Masked account number per BNK-003 (e.g. `****9012`). */
  accountNumberMasked: z.string(),
  routingCode: z.string().nullable(),
  branchName: z.string().nullable(),
  notes: z.string().nullable(),
  status: z.nativeEnum(BankAccountStatus),
  deactivatedAt: z.date().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type BankAccountResponse = z.infer<typeof bankAccountResponseSchema>;

interface BankAccountLike {
  uuid: string;
  companyUuid: string;
  accountUuid: string;
  currencyUuid: string;
  accountName: string;
  bankName: string;
  accountType: BankAccountType;
  accountNumber: string;
  routingCode: string | null;
  branchName: string | null;
  notes: string | null;
  status: BankAccountStatus;
  deactivatedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export function maskAccountNumber(accountNumber: string): string {
  const trimmed = accountNumber.trim();
  if (trimmed.length <= 4) {
    return "*".repeat(trimmed.length);
  }
  return `****${trimmed.slice(-4)}`;
}

/** Omits internal `id`/`tenantId`/audit fields (PK-003) and masks `accountNumber` (BNK-003). */
export function toBankAccountResponse(bankAccount: BankAccountLike): BankAccountResponse {
  return {
    uuid: bankAccount.uuid,
    companyUuid: bankAccount.companyUuid,
    accountUuid: bankAccount.accountUuid,
    currencyUuid: bankAccount.currencyUuid,
    accountName: bankAccount.accountName,
    bankName: bankAccount.bankName,
    accountType: bankAccount.accountType,
    accountNumberMasked: maskAccountNumber(bankAccount.accountNumber),
    routingCode: bankAccount.routingCode,
    branchName: bankAccount.branchName,
    notes: bankAccount.notes,
    status: bankAccount.status,
    deactivatedAt: bankAccount.deactivatedAt,
    createdAt: bankAccount.createdAt,
    updatedAt: bankAccount.updatedAt,
  };
}
