import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PRICE_LIST_PERMISSIONS, requirePermission } from "./price-list-authorization";
import { ISalesRepository } from "../domain/interfaces/sales-repository.interface";
import { PriceList } from "../domain/entities/price-list.entity";

export interface ListPriceListsByCompanyInput {
  tenantId: bigint;
  userUuid: string;
  companyUuid: string;
}

export interface ListPriceListsByCompanyDeps {
  repository: ISalesRepository;
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
}

export async function listPriceListsByCompany(
  input: ListPriceListsByCompanyInput,
  deps: ListPriceListsByCompanyDeps,
): Promise<PriceList[]> {
  await requirePermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, PRICE_LIST_PERMISSIONS.view);
  return deps.repository.listPriceListsByCompany(input.tenantId, input.companyUuid);
}
