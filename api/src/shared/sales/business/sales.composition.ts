// Composition root (05_CODING_STANDARDS.md Ch.10.4) — the one place that
// wires concrete implementations to the interfaces every use-case service
// depends on. No DI container (Ch.10.5); plain manual construction. Not
// used by unit tests, which build their own fake `deps` (Ch.10.6) — this
// file is for the Presentation layer to import, mirroring Organization's
// own `organization.composition.ts` exactly.
//
// Cross-module contracts (ADR-005 §5): Inventory's and Organization's
// published factories are imported from their `module.manifest.ts` only —
// never their repositories or services — and passed through `deps`, so Sales
// use cases depend solely on the contract interfaces.
import { PrismaSalesRepository } from "../repository/sales.repository";
import { PrismaTransactionRunner } from "../repository/prisma-transaction-runner";
import { SystemClock } from "./system-clock";
import {
  createInventoryProductPricingContract,
  createInventoryStockReservationContract,
} from "../../inventory/module.manifest";
import { createOrganizationCompanyTimeZoneContract } from "../../organization/module.manifest";
import { createAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { createAccountingJournalPostingContract } from "../../accounting/module.manifest";

export function createSalesDependencies() {
  return {
    repository: new PrismaSalesRepository(),
    transactionRunner: new PrismaTransactionRunner(),
    clock: new SystemClock(),
    inventoryProductPricing: createInventoryProductPricingContract(),
    inventoryStockReservation: createInventoryStockReservationContract(),
    organizationCompanyTimeZone: createOrganizationCompanyTimeZoneContract(),
    authorizationPermissionCheck: createAuthorizationPermissionCheckContract(),
    accountingJournalPosting: createAccountingJournalPostingContract(),
  };
}

/** The shape every Presentation-layer controller in this module depends on — real deps here, fakes in tests (Ch.10.6). */
export type SalesDependencies = ReturnType<typeof createSalesDependencies>;
