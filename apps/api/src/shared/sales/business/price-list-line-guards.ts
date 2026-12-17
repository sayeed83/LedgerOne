// Shared Price List Line validation used by this module's line use cases
// (00_BUSINESS_RULES.md Ch.46) — Price List / line lookup, Product
// eligibility through Inventory's published contract (ADR-005 §2, never an
// Inventory import), and Ch.46.8's value checks. Mirrors `price-list-line-
// rules.ts`'s non-`.service.ts` helper placement.
//
// Every lookup is tenant-scoped (06_DATABASE_STANDARDS.md MT-002): a Price
// List, line, or Product belonging to another tenant is indistinguishable
// from one that does not exist.
import type { IInventoryProductPricingContract } from "../../inventory/module.manifest";
import { ISalesRepository } from "../domain/interfaces/sales-repository.interface";
import { PriceList } from "../domain/entities/price-list.entity";
import { PriceListLine } from "../domain/entities/price-list-line.entity";
import {
  PriceListNotFoundError,
  PriceListLineNotFoundError,
  ProductNotFoundError,
  ProductCompanyMismatchError,
  ProductWithoutBaseUnitError,
  InvalidPriceListLinePriceError,
  InvalidPriceListLineMinimumQuantityError,
  InvalidPriceListLineDateRangeError,
} from "../domain/errors/sales.errors";
import { compareDecimalStrings, isNonNegativeDecimalString } from "./price-list-line-rules";

export async function loadPriceList(
  repository: ISalesRepository,
  tenantId: bigint,
  priceListUuid: string,
): Promise<PriceList> {
  const priceList = await repository.findPriceListByUuid(tenantId, priceListUuid);
  if (!priceList) {
    throw new PriceListNotFoundError(priceListUuid);
  }
  return priceList;
}

/** Loads a line and its Price List; a line that is not on that Price List is reported as not found. */
export async function loadPriceListLine(
  repository: ISalesRepository,
  tenantId: bigint,
  priceListUuid: string,
  lineUuid: string,
): Promise<{ priceList: PriceList; line: PriceListLine }> {
  const priceList = await loadPriceList(repository, tenantId, priceListUuid);
  const line = await repository.findPriceListLineByUuid(tenantId, lineUuid);
  if (!line || line.priceListId !== priceList.id) {
    throw new PriceListLineNotFoundError(lineUuid);
  }
  return { priceList, line };
}

/** PRC-003 (base Unit) and PRC-004 (same Company as the Price List), via Inventory's published contract. */
export async function assertProductEligible(
  inventoryProductPricing: IInventoryProductPricingContract,
  tenantId: bigint,
  priceList: PriceList,
  productUuid: string,
): Promise<void> {
  const facts = await inventoryProductPricing.getProductPricingFacts(tenantId, productUuid);
  if (!facts) {
    throw new ProductNotFoundError(productUuid);
  }
  if (facts.companyUuid !== priceList.companyUuid) {
    throw new ProductCompanyMismatchError(productUuid, priceList.uuid);
  }
  if (!facts.hasBaseUnit) {
    throw new ProductWithoutBaseUnitError(productUuid);
  }
}

/** Ch.46.8: price is a non-negative amount. */
export function assertValidPrice(price: string): void {
  if (!isNonNegativeDecimalString(price)) {
    throw new InvalidPriceListLinePriceError(price);
  }
}

/** Ch.46.8 / PRC-003: minimum quantity is at least 1. */
export function assertValidMinimumQuantity(minimumQuantity: string): void {
  if (!isNonNegativeDecimalString(minimumQuantity) || compareDecimalStrings(minimumQuantity, "1") < 0) {
    throw new InvalidPriceListLineMinimumQuantityError(minimumQuantity);
  }
}

/** Ch.46.8: an end date, when present, is not earlier than the start date. */
export function assertValidDateRange(effectiveStartDate: string, effectiveEndDate: string | null): void {
  if (effectiveEndDate !== null && effectiveEndDate < effectiveStartDate) {
    throw new InvalidPriceListLineDateRangeError(effectiveStartDate, effectiveEndDate);
  }
}
