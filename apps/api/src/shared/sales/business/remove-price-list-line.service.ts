// Business layer — deletes a future-dated Price List Line
// (00_BUSINESS_RULES.md Ch.46.7 PRC-007(b)). An effective or ended line is
// never deleted (PRC-007(c)/(d)), so its price stays available for past
// transactions (§46.5, §46.16). Removal is the repository's soft delete
// (06_DATABASE_STANDARDS.md SD-001).
import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PRICE_LIST_PERMISSIONS, requirePermission } from "./price-list-authorization";
import type { IOrganizationCompanyTimeZoneContract } from "../../organization/module.manifest";
import { ISalesRepository } from "../domain/interfaces/sales-repository.interface";
import { IClock } from "../domain/interfaces/clock.interface";
import { PriceListLineEndedError, PriceListLineImmutableError } from "../domain/errors/sales.errors";
import { getCompanyCurrentDate } from "./get-company-current-date.service";
import { priceListLineState } from "./price-list-line-rules";
import { loadPriceListLine } from "./price-list-line-guards";

export interface RemovePriceListLineInput {
  tenantId: bigint;
  /** The caller — server-derived identity (ADR-008 §6), checked against this operation's permission. */
  userUuid: string;
  priceListUuid: string;
  lineUuid: string;
}

export interface RemovePriceListLineDeps {
  repository: ISalesRepository;
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
  organizationCompanyTimeZone: IOrganizationCompanyTimeZoneContract;
  clock: IClock;
}

export async function removePriceListLine(input: RemovePriceListLineInput, deps: RemovePriceListLineDeps): Promise<void> {
  await requirePermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, PRICE_LIST_PERMISSIONS.lineDelete);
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

  await repository.removePriceListLine(input.tenantId, line.uuid);
}
