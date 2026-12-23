import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import type { IInventoryProductPricingContract } from "../../inventory/module.manifest";
import { Quotation } from "../domain/entities/quotation.entity";
import { QuotationStatus } from "../domain/enums/quotation-status.enum";
import {
  InvalidQuotationStatusTransitionError,
  InvalidQuotationValidityPeriodError,
  QuotationNotFoundError,
} from "../domain/errors/sales.errors";
import { ISalesRepository } from "../domain/interfaces/sales-repository.interface";
import { fromCalendarDate, toCalendarDate } from "./price-list-line-rules";
import { QUOTATION_PERMISSIONS, requireQuotationPermission } from "./quotation-authorization";
import { prepareQuotationLines, QuotationLineInput } from "./quotation-line-resolver";

export interface UpdateQuotationInput {
  tenantId: bigint;
  userUuid: string;
  quotationUuid: string;
  currencyUuid?: string;
  quotationDate?: Date;
  validUntil?: Date;
  notes?: string | null;
  lines?: QuotationLineInput[];
  updatedBy?: bigint | null;
}

export interface UpdateQuotationDeps {
  repository: ISalesRepository;
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
  inventoryProductPricing: IInventoryProductPricingContract;
}

export async function updateQuotation(input: UpdateQuotationInput, deps: UpdateQuotationDeps): Promise<Quotation> {
  await requireQuotationPermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, QUOTATION_PERMISSIONS.edit);

  const existing = await deps.repository.findQuotationByUuid(input.tenantId, input.quotationUuid);
  if (!existing) {
    throw new QuotationNotFoundError(input.quotationUuid);
  }
  if (existing.status !== QuotationStatus.Draft) {
    throw new InvalidQuotationStatusTransitionError(existing.status, "EDIT");
  }

  const quotationDate = input.quotationDate ? toCalendarDate(input.quotationDate) : toCalendarDate(existing.quotationDate);
  const validUntil = input.validUntil ? toCalendarDate(input.validUntil) : toCalendarDate(existing.validUntil);
  if (validUntil <= quotationDate) {
    throw new InvalidQuotationValidityPeriodError(quotationDate, validUntil);
  }

  const preparedLines =
    input.lines !== undefined
      ? await prepareQuotationLines(
          {
            tenantId: input.tenantId,
            userUuid: input.userUuid,
            companyUuid: existing.companyUuid,
            quotationDate,
            lines: input.lines,
            createdBy: input.updatedBy ?? null,
          },
          deps,
        )
      : undefined;

  return deps.repository.updateQuotation(
    input.tenantId,
    existing.uuid,
    {
      currencyUuid: input.currencyUuid,
      quotationDate: input.quotationDate ? fromCalendarDate(quotationDate) : undefined,
      validUntil: input.validUntil ? fromCalendarDate(validUntil) : undefined,
      notes: input.notes,
      updatedBy: input.updatedBy ?? null,
    },
    preparedLines,
  );
}
