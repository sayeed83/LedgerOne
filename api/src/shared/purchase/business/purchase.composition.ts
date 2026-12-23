import { createAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PrismaTransactionRunner } from "../repository/prisma-transaction-runner";
import { PrismaPurchaseRepository } from "../repository/purchase.repository";
import { SystemClock } from "./system-clock";

export function createPurchaseDependencies() {
  return {
    repository: new PrismaPurchaseRepository(),
    transactionRunner: new PrismaTransactionRunner(),
    clock: new SystemClock(),
    authorizationPermissionCheck: createAuthorizationPermissionCheckContract(),
  };
}

export type PurchaseDependencies = ReturnType<typeof createPurchaseDependencies>;
