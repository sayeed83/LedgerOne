import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { Quotation } from "../domain/entities/quotation.entity";
import { QuotationStatus } from "../domain/enums/quotation-status.enum";
import {
  InvalidQuotationStatusTransitionError,
  QuotationNotFoundError,
} from "../domain/errors/sales.errors";
import { ISalesRepository } from "../domain/interfaces/sales-repository.interface";
import { QUOTATION_PERMISSIONS, requireQuotationPermission } from "./quotation-authorization";

export interface SendQuotationInput {
  tenantId: bigint;
  userUuid: string;
  quotationUuid: string;
  updatedBy?: bigint | null;
}

export interface SendQuotationDeps {
  repository: ISalesRepository;
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
}

export async function sendQuotation(input: SendQuotationInput, deps: SendQuotationDeps): Promise<Quotation> {
  await requireQuotationPermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, QUOTATION_PERMISSIONS.send);

  const quotation = await deps.repository.findQuotationByUuid(input.tenantId, input.quotationUuid);
  if (!quotation) {
    throw new QuotationNotFoundError(input.quotationUuid);
  }
  if (quotation.status !== QuotationStatus.Draft) {
    throw new InvalidQuotationStatusTransitionError(quotation.status, QuotationStatus.Sent);
  }

  return deps.repository.updateQuotation(input.tenantId, quotation.uuid, {
    status: QuotationStatus.Sent,
    updatedBy: input.updatedBy ?? null,
  });
}
