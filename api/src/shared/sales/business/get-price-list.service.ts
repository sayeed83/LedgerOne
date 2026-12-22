import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PRICE_LIST_PERMISSIONS, requirePermission } from "./price-list-authorization";
import { ISalesRepository } from "../domain/interfaces/sales-repository.interface";
import { PriceList } from "../domain/entities/price-list.entity";
import { loadPriceList } from "./price-list-line-guards";

export interface GetPriceListInput {
  tenantId: bigint;
  userUuid: string;
  priceListUuid: string;
}

export interface GetPriceListDeps {
  repository: ISalesRepository;
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
}

export async function getPriceList(input: GetPriceListInput, deps: GetPriceListDeps): Promise<PriceList> {
  await requirePermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, PRICE_LIST_PERMISSIONS.view);
  return loadPriceList(deps.repository, input.tenantId, input.priceListUuid);
}
