import { createAccountingJournalPostingContract } from "../../accounting/module.manifest";
import { createAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { createInventoryStockReservationContract } from "../../inventory/module.manifest";
import { PrismaTransactionRunner } from "../repository/prisma-transaction-runner";
import { PrismaPurchaseRepository } from "../repository/purchase.repository";
import { SystemClock } from "./system-clock";

export function createPurchaseDependencies() {
  return {
    repository: new PrismaPurchaseRepository(),
    transactionRunner: new PrismaTransactionRunner(),
    clock: new SystemClock(),
    authorizationPermissionCheck: createAuthorizationPermissionCheckContract(),
    inventoryStockReservation: createInventoryStockReservationContract(),
    accountingJournalPosting: createAccountingJournalPostingContract(),
  };
}

export type PurchaseDependencies = ReturnType<typeof createPurchaseDependencies>;
