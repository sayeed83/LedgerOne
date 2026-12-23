import { z } from "zod";
import { BankAccountStatus, BankAccountType } from "../../../business/banking-types";

export const bankAccountUuidParamSchema = z.object({
  bankAccountUuid: z.string().uuid(),
});

export const listBankAccountsQuerySchema = z.object({
  companyUuid: z.string().uuid(),
  status: z.nativeEnum(BankAccountStatus).optional(),
});

export const createBankAccountRequestSchema = z.object({
  companyUuid: z.string().uuid(),
  accountUuid: z.string().uuid(),
  currencyUuid: z.string().uuid(),
  accountName: z.string().min(1).max(120),
  bankName: z.string().min(1).max(120),
  accountType: z.nativeEnum(BankAccountType).default(BankAccountType.Checking),
  accountNumber: z.string().min(1).max(64),
  routingCode: z.string().max(64).nullable().optional(),
  branchName: z.string().max(120).nullable().optional(),
  notes: z.string().nullable().optional(),
});

export const updateBankAccountRequestSchema = z.object({
  accountName: z.string().min(1).max(120).optional(),
  bankName: z.string().min(1).max(120).optional(),
  accountType: z.nativeEnum(BankAccountType).optional(),
  accountNumber: z.string().min(1).max(64).optional(),
  routingCode: z.string().max(64).nullable().optional(),
  branchName: z.string().max(120).nullable().optional(),
  notes: z.string().nullable().optional(),
});
