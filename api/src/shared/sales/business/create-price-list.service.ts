// Business layer — creates a Price List (00_BUSINESS_RULES.md Ch.46.3/46.8):
// a Company-owned (PRC-004), long-lived record with a required name and
// Currency and no status (Ch.46.5, ADR-004). The Company is confirmed through
// Organization's published contract (ADR-005 §3) rather than trusting the
// uuid alone. Name uniqueness among the Company's non-deleted Price Lists is
// checked explicitly — the `(company_uuid, name, deleted_at)` unique index
// does not stop duplicate live rows in MySQL (NULLs are distinct). The name
// is compared as given, mirroring `createCustomer`.
//
// `currencyUuid` is not validated against Accounting — Ch.46.8 only requires
// it to be present, and ADR-005 excludes a Currency contract. Audit recording
// (§46.17) is deferred to Chapter 85 and permission enforcement belongs to
// the Presentation layer (ADR-006).
import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PRICE_LIST_PERMISSIONS, requirePermission } from "./price-list-authorization";
import { ISalesRepository } from "../domain/interfaces/sales-repository.interface";
import type { IOrganizationCompanyTimeZoneContract } from "../../organization/module.manifest";
import { PriceList } from "../domain/entities/price-list.entity";
import {
  CompanyNotFoundError,
  InvalidPriceListIdentityError,
  PriceListAlreadyExistsError,
} from "../domain/errors/sales.errors";

export interface CreatePriceListInput {
  tenantId: bigint;
  /** The caller — server-derived identity (ADR-008 §6), checked against this operation's permission. */
  userUuid: string;
  companyUuid: string;
  name: string;
  currencyUuid: string;
  createdBy?: bigint | null;
}

export interface CreatePriceListDeps {
  repository: ISalesRepository;
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
  organizationCompanyTimeZone: IOrganizationCompanyTimeZoneContract;
}

export async function createPriceList(input: CreatePriceListInput, deps: CreatePriceListDeps): Promise<PriceList> {
  await requirePermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, PRICE_LIST_PERMISSIONS.create);
  const { repository } = deps;

  if (input.name.trim() === "") {
    throw new InvalidPriceListIdentityError("name");
  }
  if (input.currencyUuid.trim() === "") {
    throw new InvalidPriceListIdentityError("currencyUuid");
  }

  const company = await deps.organizationCompanyTimeZone.getCompanyTimeZone(input.tenantId, input.companyUuid);
  if (!company) {
    throw new CompanyNotFoundError(input.companyUuid);
  }

  const existing = await repository.findPriceListByName(input.tenantId, input.companyUuid, input.name);
  if (existing) {
    throw new PriceListAlreadyExistsError(input.companyUuid, input.name);
  }

  return repository.createPriceList(input.tenantId, {
    companyUuid: input.companyUuid,
    name: input.name,
    currencyUuid: input.currencyUuid,
    createdBy: input.createdBy ?? null,
  });
}
