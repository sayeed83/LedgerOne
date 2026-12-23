// Composition root (05_CODING_STANDARDS.md Ch.10.4) — the one place that
// wires concrete implementations to the interfaces every use-case service
// depends on. No DI container (Ch.10.5); plain manual construction. Not
// used by unit tests, which build their own fake `deps` (Ch.10.6) — this
// file is for the future Presentation layer to import.
import { PrismaInventoryRepository } from "../repository/inventory.repository";
import { PrismaTransactionRunner } from "../repository/prisma-transaction-runner";
import { IInventoryProductPricingContract, getProductPricingFacts } from "./get-product-pricing-facts.service";
import {
  IInventoryStockReservationContract,
  reserveStock,
  releaseStock,
  issueReservedStock,
  issueStock,
  receiveReturnedStock,
  receiveStock,
} from "./stock-reservation.service";

export function createInventoryDependencies() {
  return {
    repository: new PrismaInventoryRepository(),
    transactionRunner: new PrismaTransactionRunner(),
  };
}

/** The shape every Presentation-layer controller in this module depends on — real deps here, fakes in tests (Ch.10.6). */
export type InventoryDependencies = ReturnType<typeof createInventoryDependencies>;

/** Factory for Inventory's published Product pricing contract (ADR-005 §2/§5) — re-exported by `module.manifest.ts` for consumer composition roots; wired to this module's own repository here, the only place permitted to construct it (Ch.10.4). */
export function createInventoryProductPricingContract(): IInventoryProductPricingContract {
  const repository = new PrismaInventoryRepository();
  return {
    getProductPricingFacts: (tenantId, productUuid) => getProductPricingFacts({ tenantId, productUuid }, { repository }),
  };
}

/** Factory for Inventory's published Stock reservation contract (ADR-011 §1, ADR-012 §1) — re-exported by `module.manifest.ts`. */
export function createInventoryStockReservationContract(): IInventoryStockReservationContract {
  const repository = new PrismaInventoryRepository();
  const transactionRunner = new PrismaTransactionRunner();
  return {
    reserveStock: (input) => reserveStock(input, { repository }),
    releaseStock: (input) => releaseStock(input, { repository }),
    issueReservedStock: (input) => issueReservedStock(input, { repository, transactionRunner }),
    issueStock: (input) => issueStock(input, { repository, transactionRunner }),
    receiveReturnedStock: (input) => receiveReturnedStock(input, { repository, transactionRunner }),
    receiveStock: (input) => receiveStock(input, { repository, transactionRunner }),
  };
}
