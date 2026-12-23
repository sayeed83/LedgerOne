import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { Quotation } from "../domain/entities/quotation.entity";
import { QuotationNotFoundError } from "../domain/errors/sales.errors";
import { ISalesRepository } from "../domain/interfaces/sales-repository.interface";
import { QUOTATION_PERMISSIONS, requireQuotationPermission } from "./quotation-authorization";

export interface GetQuotationInput {
  tenantId: bigint;
  userUuid: string;
  quotationUuid: string;
}

export interface GetQuotationDeps {
  repository: ISalesRepository;
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
}

export async function getQuotation(input: GetQuotationInput, deps: GetQuotationDeps): Promise<Quotation> {
  await requireQuotationPermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, QUOTATION_PERMISSIONS.view);
  const quotation = await deps.repository.findQuotationByUuid(input.tenantId, input.quotationUuid);
  if (!quotation) {
    throw new QuotationNotFoundError(input.quotationUuid);
  }
  return quotation;
}
