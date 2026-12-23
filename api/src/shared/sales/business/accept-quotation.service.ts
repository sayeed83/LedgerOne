import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import type { IOrganizationCompanyTimeZoneContract } from "../../organization/module.manifest";
import { Quotation } from "../domain/entities/quotation.entity";
import { QuotationStatus } from "../domain/enums/quotation-status.enum";
import {
  InvalidQuotationStatusTransitionError,
  QuotationExpiredError,
  QuotationNotFoundError,
} from "../domain/errors/sales.errors";
import { IClock } from "../domain/interfaces/clock.interface";
import { ISalesRepository } from "../domain/interfaces/sales-repository.interface";
import { getCompanyCurrentDate } from "./get-company-current-date.service";
import { toCalendarDate } from "./price-list-line-rules";
import { QUOTATION_PERMISSIONS, requireQuotationPermission } from "./quotation-authorization";

export interface QuotationResponseTransitionInput {
  tenantId: bigint;
  userUuid: string;
  quotationUuid: string;
  updatedBy?: bigint | null;
}

export interface QuotationResponseTransitionDeps {
  repository: ISalesRepository;
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
  organizationCompanyTimeZone: IOrganizationCompanyTimeZoneContract;
  clock: IClock;
}

export async function acceptQuotation(
  input: QuotationResponseTransitionInput,
  deps: QuotationResponseTransitionDeps,
): Promise<Quotation> {
  await requireQuotationPermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, QUOTATION_PERMISSIONS.respond);

  const quotation = await deps.repository.findQuotationByUuid(input.tenantId, input.quotationUuid);
  if (!quotation) {
    throw new QuotationNotFoundError(input.quotationUuid);
  }
  if (quotation.status !== QuotationStatus.Sent) {
    throw new InvalidQuotationStatusTransitionError(quotation.status, QuotationStatus.Accepted);
  }

  const today = await getCompanyCurrentDate({ tenantId: input.tenantId, companyUuid: quotation.companyUuid }, deps);
  const validUntil = toCalendarDate(quotation.validUntil);
  if (validUntil < today) {
    throw new QuotationExpiredError(quotation.uuid, validUntil);
  }

  return deps.repository.updateQuotation(input.tenantId, quotation.uuid, {
    status: QuotationStatus.Accepted,
    updatedBy: input.updatedBy ?? null,
  });
}
