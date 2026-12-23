// 03_ARCHITECTURE.md Ch.6.7 module manifest for the live Inventory module
// (`shared/inventory/`, mounted by module-registry.ts — ADR-005 §4). Also the
// module's only published surface for other modules' Business layers
// (Ch.6.6.1, enforced by scripts/lint/check-module-imports.ts): it re-exports
// exactly the published contract interface, its output type, and its factory
// (ADR-005 §5) — never a repository, entity, or internal service.
// No Domain Event bus exists yet (Ch.14 infra not built), so this module
// emits none and subscribes to none; it consumes no other module's contract.
import { ModuleManifest } from "../../common/types/module-manifest.interface";

export type {
  IInventoryProductPricingContract,
  ProductPricingFacts,
} from "./business/get-product-pricing-facts.service";
export type {
  IInventoryStockReservationContract,
  StockReservationInput,
  StockReservationResult,
  StockReservationFailureReason,
  IssueReservedStockInput,
  IssueReservedStockResult,
  IssueStockInput,
  ReceiveReturnedStockInput,
  ReceiveReturnedStockResult,
  ReceiveStockInput,
} from "./business/stock-reservation.service";
export {
  createInventoryProductPricingContract,
  createInventoryStockReservationContract,
} from "./business/inventory.composition";

export const inventoryManifest: ModuleManifest = {
  name: "Inventory",
  description: "Owns Product Categories, Units, Products, Warehouses, Stock, Stock Movements, Inventory Adjustments, Batches, and Reorder Levels.",
  // No permission keys defined for this module yet (ADR-009 §1).
  permissions: [],
  publishes: {
    contracts: ["IInventoryProductPricingContract", "IInventoryStockReservationContract"],
    events: [],
  },
  consumes: {
    contracts: [],
    events: [],
  },
};

export default inventoryManifest;
