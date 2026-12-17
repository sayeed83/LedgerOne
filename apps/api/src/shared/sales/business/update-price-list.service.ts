// Business layer — revises a Price List's name and/or Currency
// (00_BUSINESS_RULES.md Ch.46.8). Re-checks name uniqueness among the
// Company's non-deleted Price Lists only when the name actually changes,
// mirroring `updateCustomer`. PRC-006: the Currency may change only while the
// Price List has no (non-deleted) line. `companyUuid` is not updatable —
// Ch.46 documents no Price List moving between Companies (PRC-004).
import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PRICE_LIST_PERMISSIONS, requirePermission } from "./price-list-authorization";
import { ISalesRepository } from "../domain/interfaces/sales-repository.interface";
import { PriceList } from "../domain/entities/price-list.entity";
import {
  InvalidPriceListIdentityError,
  PriceListAlreadyExistsError,
  PriceListCurrencyLockedError,
} from "../domain/errors/sales.errors";
import { loadPriceList } from "./price-list-line-guards";

export interface UpdatePriceListInput {
  tenantId: bigint;
  /** The caller — server-derived identity (ADR-008 §6), checked against this operation's permission. */
  userUuid: string;
  priceListUuid: string;
  name?: string;
  currencyUuid?: string;
  updatedBy?: bigint | null;
}

export interface UpdatePriceListDeps {
  repository: ISalesRepository;
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
}

export async function updatePriceList(input: UpdatePriceListInput, deps: UpdatePriceListDeps): Promise<PriceList> {
  await requirePermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, PRICE_LIST_PERMISSIONS.edit);
  const { repository } = deps;
  const priceList = await loadPriceList(repository, input.tenantId, input.priceListUuid);

  if (input.name !== undefined && input.name.trim() === "") {
    throw new InvalidPriceListIdentityError("name");
  }
  if (input.currencyUuid !== undefined && input.currencyUuid.trim() === "") {
    throw new InvalidPriceListIdentityError("currencyUuid");
  }

  if (input.name !== undefined && input.name !== priceList.name) {
    const existing = await repository.findPriceListByName(input.tenantId, priceList.companyUuid, input.name);
    if (existing && existing.uuid !== priceList.uuid) {
      throw new PriceListAlreadyExistsError(priceList.companyUuid, input.name);
    }
  }

  if (input.currencyUuid !== undefined && input.currencyUuid !== priceList.currencyUuid) {
    const lines = await repository.listPriceListLines(input.tenantId, priceList.id);
    if (lines.length > 0) {
      throw new PriceListCurrencyLockedError(priceList.uuid);
    }
  }

  return repository.updatePriceList(input.tenantId, priceList.uuid, {
    name: input.name,
    currencyUuid: input.currencyUuid,
    updatedBy: input.updatedBy ?? null,
  });
}
