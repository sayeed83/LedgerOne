import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import type { IInventoryProductPricingContract } from "../../inventory/module.manifest";
import type { IOrganizationCompanyTimeZoneContract } from "../../organization/module.manifest";
import { Quotation } from "../domain/entities/quotation.entity";
import {
  CompanyNotFoundError,
  CustomerNotFoundError,
  InvalidQuotationValidityPeriodError,
  QuotationAlreadyExistsError,
  QuotationCustomerCompanyMismatchError,
  QuotationNotFoundError,
} from "../domain/errors/sales.errors";
import { ISalesRepository } from "../domain/interfaces/sales-repository.interface";
import { fromCalendarDate, toCalendarDate } from "./price-list-line-rules";
import { QUOTATION_PERMISSIONS, requireQuotationPermission } from "./quotation-authorization";
import { prepareQuotationLines, QuotationLineInput } from "./quotation-line-resolver";

export interface CreateQuotationInput {
  tenantId: bigint;
  userUuid: string;
  companyUuid: string;
  customerUuid: string;
  quotationNumber: string;
  currencyUuid: string;
  quotationDate: Date;
  validUntil: Date;
  previousQuotationUuid?: string | null;
  notes?: string | null;
  lines: QuotationLineInput[];
  createdBy?: bigint | null;
}

export interface CreateQuotationDeps {
  repository: ISalesRepository;
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
  inventoryProductPricing: IInventoryProductPricingContract;
  organizationCompanyTimeZone: IOrganizationCompanyTimeZoneContract;
}

export async function createQuotation(input: CreateQuotationInput, deps: CreateQuotationDeps): Promise<Quotation> {
  await requireQuotationPermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, QUOTATION_PERMISSIONS.create);

  const quotationDate = toCalendarDate(input.quotationDate);
  const validUntil = toCalendarDate(input.validUntil);
  if (validUntil <= quotationDate) {
    throw new InvalidQuotationValidityPeriodError(quotationDate, validUntil);
  }

  const company = await deps.organizationCompanyTimeZone.getCompanyTimeZone(input.tenantId, input.companyUuid);
  if (!company) {
    throw new CompanyNotFoundError(input.companyUuid);
  }

  const customer = await deps.repository.findCustomerByUuid(input.tenantId, input.customerUuid);
  if (!customer) {
    throw new CustomerNotFoundError(input.customerUuid);
  }
  if (customer.companyUuid !== input.companyUuid) {
    throw new QuotationCustomerCompanyMismatchError(input.customerUuid, input.companyUuid);
  }

  const existing = await deps.repository.findQuotationByNumber(input.tenantId, input.companyUuid, input.quotationNumber);
  if (existing) {
    throw new QuotationAlreadyExistsError(input.companyUuid, input.quotationNumber);
  }

  let revisionNumber = 1;
  let previousQuotationId: bigint | null = null;
  if (input.previousQuotationUuid) {
    const previous = await deps.repository.findQuotationByUuid(input.tenantId, input.previousQuotationUuid);
    if (!previous) {
      throw new QuotationNotFoundError(input.previousQuotationUuid);
    }
    previousQuotationId = previous.id;
    revisionNumber = previous.revisionNumber + 1;
  }

  const lines = await prepareQuotationLines(
    {
      tenantId: input.tenantId,
      userUuid: input.userUuid,
      companyUuid: input.companyUuid,
      quotationDate,
      lines: input.lines,
      createdBy: input.createdBy ?? null,
    },
    deps,
  );

  return deps.repository.createQuotation(
    input.tenantId,
    {
      companyUuid: input.companyUuid,
      customerId: customer.id,
      quotationNumber: input.quotationNumber,
      currencyUuid: input.currencyUuid,
      quotationDate: fromCalendarDate(quotationDate),
      validUntil: fromCalendarDate(validUntil),
      revisionNumber,
      previousQuotationId,
      notes: input.notes ?? null,
      createdBy: input.createdBy ?? null,
    },
    lines,
  );
}
