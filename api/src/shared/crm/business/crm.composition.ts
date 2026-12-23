import { createAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PrismaCrmRepository } from "../repository/crm.repository";
import { PrismaTransactionRunner } from "../repository/prisma-transaction-runner";

export function createCrmDependencies() {
  return {
    repository: new PrismaCrmRepository(),
    transactionRunner: new PrismaTransactionRunner(),
    authorizationPermissionCheck: createAuthorizationPermissionCheckContract(),
  };
}

export type CrmDependencies = ReturnType<typeof createCrmDependencies>;
