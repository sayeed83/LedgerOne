// Business layer — sets, moves, or clears (`null`, open-ended) a Price List
// Line's end date (00_BUSINESS_RULES.md Ch.46.7 PRC-007(c)) — the only change
// permitted on an effective line, and also allowed on a future-dated one. The
// new end date may not be earlier than the Company's current date nor the
// line's start date (Ch.46.8). An ended line cannot be changed, so it can
// never be reopened (PRC-007(d)). Lengthening a line is re-checked against
// PRC-001 (overlap with the same Product and minimum quantity).
import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PRICE_LIST_PERMISSIONS, requirePermission } from "./price-list-authorization";
import type { IOrganizationCompanyTimeZoneContract } from "../../organization/module.manifest";
import { ISalesRepository } from "../domain/interfaces/sales-repository.interface";
import { IClock } from "../domain/interfaces/clock.interface";
import { PriceListLine } from "../domain/entities/price-list-line.entity";
import {
  PriceListLineBackdatedError,
  PriceListLineEndedError,
  PriceListLineOverlapError,
} from "../domain/errors/sales.errors";
import { getCompanyCurrentDate } from "./get-company-current-date.service";
import { findOverlappingLine, fromCalendarDate, priceListLineState, toCalendarDate } from "./price-list-line-rules";
import { assertValidDateRange, loadPriceListLine } from "./price-list-line-guards";

export interface SetPriceListLineEndDateInput {
  tenantId: bigint;
  /** The caller — server-derived identity (ADR-008 §6), checked against this operation's permission. */
  userUuid: string;
  priceListUuid: string;
  lineUuid: string;
  /** `null` makes the line open-ended. */
  effectiveEndDate: Date | null;
  updatedBy?: bigint | null;
}

export interface SetPriceListLineEndDateDeps {
  repository: ISalesRepository;
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
  organizationCompanyTimeZone: IOrganizationCompanyTimeZoneContract;
  clock: IClock;
}

export async function setPriceListLineEndDate(
  input: SetPriceListLineEndDateInput,
  deps: SetPriceListLineEndDateDeps,
): Promise<PriceListLine> {
  await requirePermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, PRICE_LIST_PERMISSIONS.lineEdit);
  const { repository } = deps;
  const { priceList, line } = await loadPriceListLine(repository, input.tenantId, input.priceListUuid, input.lineUuid);

  const today = await getCompanyCurrentDate({ tenantId: input.tenantId, companyUuid: priceList.companyUuid }, deps);
  if (priceListLineState(line, today) === "ended") {
    throw new PriceListLineEndedError(line.uuid);
  }

  const start = toCalendarDate(line.effectiveStartDate);
  const end = input.effectiveEndDate === null ? null : toCalendarDate(input.effectiveEndDate);
  if (end !== null && end < today) {
    throw new PriceListLineBackdatedError(end, today);
  }
  assertValidDateRange(start, end);

  const existing = await repository.listPriceListLines(input.tenantId, priceList.id, line.productUuid);
  const conflict = findOverlappingLine(
    existing,
    { minimumQuantity: line.minimumQuantity, effectiveStartDate: start, effectiveEndDate: end },
    line.uuid,
  );
  if (conflict) {
    throw new PriceListLineOverlapError(line.productUuid, line.minimumQuantity, conflict.uuid);
  }

  return repository.updatePriceListLine(input.tenantId, line.uuid, {
    effectiveEndDate: end === null ? null : fromCalendarDate(end),
    updatedBy: input.updatedBy ?? null,
  });
}
