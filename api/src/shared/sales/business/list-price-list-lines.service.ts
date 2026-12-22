import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PRICE_LIST_PERMISSIONS, requirePermission } from "./price-list-authorization";
import { ISalesRepository } from "../domain/interfaces/sales-repository.interface";
import { PriceListLine } from "../domain/entities/price-list-line.entity";
import { loadPriceList } from "./price-list-line-guards";

export interface ListPriceListLinesInput {
  tenantId: bigint;
  userUuid: string;
  priceListUuid: string;
  productUuid?: string;
}

export interface ListPriceListLinesDeps {
  repository: ISalesRepository;
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
}

export async function listPriceListLines(
  input: ListPriceListLinesInput,
  deps: ListPriceListLinesDeps,
): Promise<PriceListLine[]> {
  await requirePermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, PRICE_LIST_PERMISSIONS.view);
  const priceList = await loadPriceList(deps.repository, input.tenantId, input.priceListUuid);
  return deps.repository.listPriceListLines(input.tenantId, priceList.id, input.productUuid);
}
