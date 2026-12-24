import { createAccountingJournalPostingContract } from "../../accounting/module.manifest";
import { createAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PrismaPayrollRepository } from "../repository/payroll.repository";
import { PrismaTransactionRunner } from "../repository/prisma-transaction-runner";

export function createPayrollDependencies() {
  return {
    repository: new PrismaPayrollRepository(),
    transactionRunner: new PrismaTransactionRunner(),
    authorizationPermissionCheck: createAuthorizationPermissionCheckContract(),
    accountingJournalPosting: createAccountingJournalPostingContract(),
  };
}

export type PayrollDependencies = ReturnType<typeof createPayrollDependencies>;
