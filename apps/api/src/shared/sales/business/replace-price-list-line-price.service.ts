// Business layer — changes the price of an effective Price List Line the
// only way PRC-007 permits (00_BUSINESS_RULES.md Ch.46.5/46.7): the existing
// line is ended the day before the replacement starts, and a replacement line
// with the same Product and minimum quantity is added with the new price. The
// original line is kept unchanged otherwise, preserving past pricing
// (§46.16).
//
// Rules applied:
//   - only an effective line is replaced — a future-dated line is edited in
//     place (`updatePriceListLine`), an ended line cannot change;
//   - the existing line's new end date (replacement start − 1) is not earlier
//     than the Company's current date, so the replacement starts after today;
//   - ending only shortens: the replacement must start no later than the day
//     after the existing line's current end date;
//   - the replacement passes the same checks as any new line (Ch.46.8,
//     PRC-001, PRC-003, PRC-004).
//
// Both writes run in one transaction (`ITransactionRunner`) — if either
// fails, neither lands. The PRC-001 overlap read runs before the transaction
// (accepted race, Chapter 46 prerequisite decision A).
import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PRICE_LIST_PERMISSIONS, requirePermission } from "./price-list-authorization";
import type { IInventoryProductPricingContract } from "../../inventory/module.manifest";
import type { IOrganizationCompanyTimeZoneContract } from "../../organization/module.manifest";
import { ISalesRepository } from "../domain/interfaces/sales-repository.interface";
import { IClock } from "../domain/interfaces/clock.interface";
import { ITransactionRunner } from "../domain/interfaces/transaction-runner.interface";
import { PriceListLine } from "../domain/entities/price-list-line.entity";
import {
  InvalidPriceListLineDateRangeError,
  PriceListLineBackdatedError,
  PriceListLineEndedError,
  PriceListLineNotEffectiveError,
  PriceListLineOverlapError,
} from "../domain/errors/sales.errors";
import { getCompanyCurrentDate } from "./get-company-current-date.service";
import {
  findOverlappingLine,
  fromCalendarDate,
  previousCalendarDate,
  priceListLineState,
  toCalendarDate,
} from "./price-list-line-rules";
import { assertProductEligible, assertValidDateRange, assertValidPrice, loadPriceListLine } from "./price-list-line-guards";

export interface ReplacePriceListLinePriceInput {
  tenantId: bigint;
  /** The caller — server-derived identity (ADR-008 §6), checked against this operation's permission. */
  userUuid: string;
  priceListUuid: string;
  lineUuid: string;
  price: string;
  /** The replacement's first effective date; the existing line ends the day before. */
  effectiveStartDate: Date;
  /** The replacement's end date; omitted or `null` is open-ended. */
  effectiveEndDate?: Date | null;
  updatedBy?: bigint | null;
}

export interface ReplacePriceListLinePriceDeps {
  repository: ISalesRepository;
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
  transactionRunner: ITransactionRunner;
  inventoryProductPricing: IInventoryProductPricingContract;
  organizationCompanyTimeZone: IOrganizationCompanyTimeZoneContract;
  clock: IClock;
}

export interface ReplacePriceListLinePriceResult {
  endedLine: PriceListLine;
  replacementLine: PriceListLine;
}

export async function replacePriceListLinePrice(
  input: ReplacePriceListLinePriceInput,
  deps: ReplacePriceListLinePriceDeps,
): Promise<ReplacePriceListLinePriceResult> {
  await requirePermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, PRICE_LIST_PERMISSIONS.lineReplace);
  const { repository } = deps;
  const { priceList, line } = await loadPriceListLine(repository, input.tenantId, input.priceListUuid, input.lineUuid);

  const today = await getCompanyCurrentDate({ tenantId: input.tenantId, companyUuid: priceList.companyUuid }, deps);
  const state = priceListLineState(line, today);
  if (state === "ended") {
    throw new PriceListLineEndedError(line.uuid);
  }
  if (state === "future") {
    throw new PriceListLineNotEffectiveError(line.uuid);
  }

  const replacementStart = toCalendarDate(input.effectiveStartDate);
  const replacementEnd = input.effectiveEndDate ? toCalendarDate(input.effectiveEndDate) : null;
  const existingNewEnd = previousCalendarDate(replacementStart);
  if (existingNewEnd < today) {
    throw new PriceListLineBackdatedError(existingNewEnd, today);
  }
  const existingEnd = line.effectiveEndDate === null ? null : toCalendarDate(line.effectiveEndDate);
  if (existingEnd !== null && existingNewEnd > existingEnd) {
    throw new InvalidPriceListLineDateRangeError(replacementStart, existingEnd);
  }

  assertValidPrice(input.price);
  assertValidDateRange(replacementStart, replacementEnd);
  await assertProductEligible(deps.inventoryProductPricing, input.tenantId, priceList, line.productUuid);

  const existing = await repository.listPriceListLines(input.tenantId, priceList.id, line.productUuid);
  const conflict = findOverlappingLine(
    existing,
    { minimumQuantity: line.minimumQuantity, effectiveStartDate: replacementStart, effectiveEndDate: replacementEnd },
    line.uuid,
  );
  if (conflict) {
    throw new PriceListLineOverlapError(line.productUuid, line.minimumQuantity, conflict.uuid);
  }

  return deps.transactionRunner.run(async (tx) => {
    const endedLine = await repository.updatePriceListLine(
      input.tenantId,
      line.uuid,
      { effectiveEndDate: fromCalendarDate(existingNewEnd), updatedBy: input.updatedBy ?? null },
      tx,
    );
    const replacementLine = await repository.addPriceListLine(
      input.tenantId,
      priceList.id,
      {
        productUuid: line.productUuid,
        price: input.price,
        minimumQuantity: line.minimumQuantity,
        effectiveStartDate: fromCalendarDate(replacementStart),
        effectiveEndDate: replacementEnd === null ? null : fromCalendarDate(replacementEnd),
        createdBy: input.updatedBy ?? null,
      },
      tx,
    );
    return { endedLine, replacementLine };
  });
}
