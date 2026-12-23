import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { Quotation } from "../domain/entities/quotation.entity";
import { ISalesRepository } from "../domain/interfaces/sales-repository.interface";
import { QUOTATION_PERMISSIONS, requireQuotationPermission } from "./quotation-authorization";

export interface ListQuotationsByCompanyInput {
  tenantId: bigint;
  userUuid: string;
  companyUuid: string;
}

export interface ListQuotationsByCompanyDeps {
  repository: ISalesRepository;
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
}

export async function listQuotationsByCompany(
  input: ListQuotationsByCompanyInput,
  deps: ListQuotationsByCompanyDeps,
): Promise<Quotation[]> {
  await requireQuotationPermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, QUOTATION_PERMISSIONS.view);
  return deps.repository.listQuotationsByCompany(input.tenantId, input.companyUuid);
}
