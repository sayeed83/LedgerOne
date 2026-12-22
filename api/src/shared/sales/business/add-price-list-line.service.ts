// Business layer — adds a line to a Price List (00_BUSINESS_RULES.md
// Ch.46.3): one Product's price from a minimum quantity over an inclusive
// effective date range. Enforces:
//   - Ch.46.8 — non-negative price, minimum quantity ≥ 1, end ≥ start;
//   - PRC-003/PRC-004 — the Product has a base Unit and belongs to the Price
//     List's Company (Inventory's published contract, ADR-005 §2);
//   - PRC-007 — the start date is not earlier than the Company's current date
//     (Company Time Zone via `getCompanyCurrentDate`, ADR-005 §6);
//   - PRC-001 — no overlap with another line of the same Product and minimum
//     quantity. The overlap read runs before the write, outside any
//     transaction — the accepted small concurrent-write race (Chapter 46
//     prerequisite decision A).
import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PRICE_LIST_PERMISSIONS, requirePermission } from "./price-list-authorization";
import type { IInventoryProductPricingContract } from "../../inventory/module.manifest";
import type { IOrganizationCompanyTimeZoneContract } from "../../organization/module.manifest";
import { ISalesRepository } from "../domain/interfaces/sales-repository.interface";
import { IClock } from "../domain/interfaces/clock.interface";
import { PriceListLine } from "../domain/entities/price-list-line.entity";
import { PriceListLineBackdatedError, PriceListLineOverlapError } from "../domain/errors/sales.errors";
import { getCompanyCurrentDate } from "./get-company-current-date.service";
import { findOverlappingLine, fromCalendarDate, toCalendarDate } from "./price-list-line-rules";
import {
  assertProductEligible,
  assertValidDateRange,
  assertValidMinimumQuantity,
  assertValidPrice,
  loadPriceList,
} from "./price-list-line-guards";

export interface AddPriceListLineInput {
  tenantId: bigint;
  /** The caller — server-derived identity (ADR-008 §6), checked against this operation's permission. */
  userUuid: string;
  priceListUuid: string;
  productUuid: string;
  price: string;
  minimumQuantity: string;
  effectiveStartDate: Date;
  effectiveEndDate?: Date | null;
  createdBy?: bigint | null;
}

export interface AddPriceListLineDeps {
  repository: ISalesRepository;
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
  inventoryProductPricing: IInventoryProductPricingContract;
  organizationCompanyTimeZone: IOrganizationCompanyTimeZoneContract;
  clock: IClock;
}

export async function addPriceListLine(input: AddPriceListLineInput, deps: AddPriceListLineDeps): Promise<PriceListLine> {
  await requirePermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, PRICE_LIST_PERMISSIONS.lineCreate);
  const { repository } = deps;
  const priceList = await loadPriceList(repository, input.tenantId, input.priceListUuid);

  const start = toCalendarDate(input.effectiveStartDate);
  const end = input.effectiveEndDate ? toCalendarDate(input.effectiveEndDate) : null;
  assertValidPrice(input.price);
  assertValidMinimumQuantity(input.minimumQuantity);
  assertValidDateRange(start, end);

  await assertProductEligible(deps.inventoryProductPricing, input.tenantId, priceList, input.productUuid);

  const today = await getCompanyCurrentDate({ tenantId: input.tenantId, companyUuid: priceList.companyUuid }, deps);
  if (start < today) {
    throw new PriceListLineBackdatedError(start, today);
  }

  const existing = await repository.listPriceListLines(input.tenantId, priceList.id, input.productUuid);
  const conflict = findOverlappingLine(existing, {
    minimumQuantity: input.minimumQuantity,
    effectiveStartDate: start,
    effectiveEndDate: end,
  });
  if (conflict) {
    throw new PriceListLineOverlapError(input.productUuid, input.minimumQuantity, conflict.uuid);
  }

  return repository.addPriceListLine(input.tenantId, priceList.id, {
    productUuid: input.productUuid,
    price: input.price,
    minimumQuantity: input.minimumQuantity,
    effectiveStartDate: fromCalendarDate(start),
    effectiveEndDate: end === null ? null : fromCalendarDate(end),
    createdBy: input.createdBy ?? null,
  });
}
