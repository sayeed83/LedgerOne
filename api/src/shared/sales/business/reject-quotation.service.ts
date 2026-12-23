import { Quotation } from "../domain/entities/quotation.entity";
import { QuotationStatus } from "../domain/enums/quotation-status.enum";
import {
  InvalidQuotationStatusTransitionError,
  QuotationExpiredError,
  QuotationNotFoundError,
} from "../domain/errors/sales.errors";
import { getCompanyCurrentDate } from "./get-company-current-date.service";
import { toCalendarDate } from "./price-list-line-rules";
import { QUOTATION_PERMISSIONS, requireQuotationPermission } from "./quotation-authorization";
import { QuotationResponseTransitionDeps, QuotationResponseTransitionInput } from "./accept-quotation.service";

export async function rejectQuotation(
  input: QuotationResponseTransitionInput,
  deps: QuotationResponseTransitionDeps,
): Promise<Quotation> {
  await requireQuotationPermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, QUOTATION_PERMISSIONS.respond);

  const quotation = await deps.repository.findQuotationByUuid(input.tenantId, input.quotationUuid);
  if (!quotation) {
    throw new QuotationNotFoundError(input.quotationUuid);
  }
  if (quotation.status !== QuotationStatus.Sent) {
    throw new InvalidQuotationStatusTransitionError(quotation.status, QuotationStatus.Rejected);
  }

  const today = await getCompanyCurrentDate({ tenantId: input.tenantId, companyUuid: quotation.companyUuid }, deps);
  const validUntil = toCalendarDate(quotation.validUntil);
  if (validUntil < today) {
    throw new QuotationExpiredError(quotation.uuid, validUntil);
  }

  return deps.repository.updateQuotation(input.tenantId, quotation.uuid, {
    status: QuotationStatus.Rejected,
    updatedBy: input.updatedBy ?? null,
  });
}
