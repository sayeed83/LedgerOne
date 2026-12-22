// Business layer — edits a future-dated Price List Line in place
// (00_BUSINESS_RULES.md Ch.46.7 PRC-007(b)): any of its Product, price,
// minimum quantity, and dates may change, and the edited start date may not
// be earlier than the Company's current date. An effective line may only have
// its end date changed (`setPriceListLineEndDate`), and a price change on it
// is a replacement (`replacePriceListLinePrice`); an ended line cannot be
// changed at all. The edited line is re-validated exactly like a new one
// (Ch.46.8, PRC-001, PRC-003, PRC-004), excluding itself from the overlap
// check. The Product is re-checked only when it changes, mirroring
// `updateCustomer`'s "only re-check the field that changes" pattern.
import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PRICE_LIST_PERMISSIONS, requirePermission } from "./price-list-authorization";
import type { IInventoryProductPricingContract } from "../../inventory/module.manifest";
import type { IOrganizationCompanyTimeZoneContract } from "../../organization/module.manifest";
import { ISalesRepository } from "../domain/interfaces/sales-repository.interface";
import { IClock } from "../domain/interfaces/clock.interface";
import { PriceListLine } from "../domain/entities/price-list-line.entity";
import {
  PriceListLineBackdatedError,
  PriceListLineEndedError,
  PriceListLineImmutableError,
  PriceListLineOverlapError,
} from "../domain/errors/sales.errors";
import { getCompanyCurrentDate } from "./get-company-current-date.service";
import { findOverlappingLine, fromCalendarDate, priceListLineState, toCalendarDate } from "./price-list-line-rules";
import {
  assertProductEligible,
  assertValidDateRange,
  assertValidMinimumQuantity,
  assertValidPrice,
  loadPriceListLine,
} from "./price-list-line-guards";

export interface UpdatePriceListLineInput {
  tenantId: bigint;
  /** The caller — server-derived identity (ADR-008 §6), checked against this operation's permission. */
  userUuid: string;
  priceListUuid: string;
  lineUuid: string;
  productUuid?: string;
  price?: string;
  minimumQuantity?: string;
  effectiveStartDate?: Date;
  effectiveEndDate?: Date | null;
  updatedBy?: bigint | null;
}

export interface UpdatePriceListLineDeps {
  repository: ISalesRepository;
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
  inventoryProductPricing: IInventoryProductPricingContract;
  organizationCompanyTimeZone: IOrganizationCompanyTimeZoneContract;
  clock: IClock;
}

export async function updatePriceListLine(
  input: UpdatePriceListLineInput,
  deps: UpdatePriceListLineDeps,
): Promise<PriceListLine> {
  await requirePermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, PRICE_LIST_PERMISSIONS.lineEdit);
  const { repository } = deps;
  const { priceList, line } = await loadPriceListLine(repository, input.tenantId, input.priceListUuid, input.lineUuid);

  const today = await getCompanyCurrentDate({ tenantId: input.tenantId, companyUuid: priceList.companyUuid }, deps);
  const state = priceListLineState(line, today);
  if (state === "ended") {
    throw new PriceListLineEndedError(line.uuid);
  }
  if (state === "effective") {
    throw new PriceListLineImmutableError(line.uuid);
  }

  const productUuid = input.productUuid ?? line.productUuid;
  const price = input.price ?? line.price;
  const minimumQuantity = input.minimumQuantity ?? line.minimumQuantity;
  const start = input.effectiveStartDate ? toCalendarDate(input.effectiveStartDate) : toCalendarDate(line.effectiveStartDate);
  const endSource = input.effectiveEndDate === undefined ? line.effectiveEndDate : input.effectiveEndDate;
  const end = endSource === null ? null : toCalendarDate(endSource);

  assertValidPrice(price);
  assertValidMinimumQuantity(minimumQuantity);
  assertValidDateRange(start, end);
  if (start < today) {
    throw new PriceListLineBackdatedError(start, today);
  }
  if (productUuid !== line.productUuid) {
    await assertProductEligible(deps.inventoryProductPricing, input.tenantId, priceList, productUuid);
  }

  const existing = await repository.listPriceListLines(input.tenantId, priceList.id, productUuid);
  const conflict = findOverlappingLine(
    existing,
    { minimumQuantity, effectiveStartDate: start, effectiveEndDate: end },
    line.uuid,
  );
  if (conflict) {
    throw new PriceListLineOverlapError(productUuid, minimumQuantity, conflict.uuid);
  }

  return repository.updatePriceListLine(input.tenantId, line.uuid, {
    productUuid: input.productUuid,
    price: input.price,
    minimumQuantity: input.minimumQuantity,
    effectiveStartDate: input.effectiveStartDate ? fromCalendarDate(start) : undefined,
    effectiveEndDate: input.effectiveEndDate === undefined ? undefined : end === null ? null : fromCalendarDate(end),
    updatedBy: input.updatedBy ?? null,
  });
}
