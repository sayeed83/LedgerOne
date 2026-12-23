import {
  createAccountingBankAccountValidationContract,
  createAccountingJournalPostingContract,
} from "../../accounting/module.manifest";
import { createAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PrismaBankingRepository } from "../repository/banking.repository";
import { PrismaTransactionRunner } from "../repository/prisma-transaction-runner";
import { SystemClock } from "./system-clock";

export function createBankingDependencies() {
  return {
    repository: new PrismaBankingRepository(),
    transactionRunner: new PrismaTransactionRunner(),
    clock: new SystemClock(),
    authorizationPermissionCheck: createAuthorizationPermissionCheckContract(),
    accountingValidation: createAccountingBankAccountValidationContract(),
    accountingJournalPosting: createAccountingJournalPostingContract(),
  };
}

export type BankingDependencies = ReturnType<typeof createBankingDependencies>;
