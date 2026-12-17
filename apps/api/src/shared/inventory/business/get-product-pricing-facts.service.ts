// Business layer — Inventory's first published cross-module contract
// (ADR-005 §2, 03_ARCHITECTURE.md Ch.6.6.1): the read-only Product facts the
// Sales Price List rules need (00_BUSINESS_RULES.md Ch.46 PRC-003 base Unit,
// PRC-004 Company ownership), and nothing more. Never exposes the Product
// entity, internal ids (06_DATABASE_STANDARDS.md PK-003), Prisma types, or
// Inventory error classes. Published to other modules only through
// `module.manifest.ts`, wired by `createInventoryProductPricingContract`
// (inventory.composition.ts).
//
// `hasBaseUnit` is `unitId !== null` (ADR-005 §2): Ch.36.6/36.10 name a
// Product's single assigned Unit its base Unit, and `unitId` is nullable
// only because Ch.34.8 requires it solely for Stocked Products. Whether that
// Unit is itself a base Unit, and any conversion (UNT-002), are out of scope.
//
// A missing, soft-deleted, or other-tenant Product returns `null` (ADR-005
// §7) — `findProductByUuid` already filters `{ tenantId, uuid, deletedAt:
// null }` (MT-002). Repository/infrastructure errors propagate unchanged.
import { IInventoryRepository } from "../domain/interfaces/inventory-repository.interface";

/** The published Product facts (ADR-005 §2). */
export interface ProductPricingFacts {
  productUuid: string;
  companyUuid: string;
  hasBaseUnit: boolean;
}

/** Inventory's published contract for Product pricing facts (ADR-005 §2). */
export interface IInventoryProductPricingContract {
  getProductPricingFacts(tenantId: bigint, productUuid: string): Promise<ProductPricingFacts | null>;
}

export interface GetProductPricingFactsInput {
  tenantId: bigint;
  productUuid: string;
}

export interface GetProductPricingFactsDeps {
  repository: IInventoryRepository;
}

export async function getProductPricingFacts(
  input: GetProductPricingFactsInput,
  deps: GetProductPricingFactsDeps,
): Promise<ProductPricingFacts | null> {
  const product = await deps.repository.findProductByUuid(input.tenantId, input.productUuid);
  if (!product) {
    return null;
  }
  return {
    productUuid: product.uuid,
    companyUuid: product.companyUuid,
    hasBaseUnit: product.unitId !== null,
  };
}
