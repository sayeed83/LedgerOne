// Business layer — assigns a Customer's Price List, or clears it with
// `priceListUuid: null` (00_BUSINESS_RULES.md Ch.46.7 PRC-005: zero or one
// Price List per Customer; Ch.45.3). PRC-004: the Price List must belong to
// the Customer's own Company. Both lookups are tenant-scoped, so another
// tenant's Customer or Price List is reported as not found. Uses
// `updateCustomer` with only `priceListId`, leaving every other Customer
// field and behaviour untouched — no Customer Segment or other pricing
// classification exists (§46.1).
import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PRICE_LIST_PERMISSIONS, requirePermission } from "./price-list-authorization";
import { ISalesRepository } from "../domain/interfaces/sales-repository.interface";
import { Customer } from "../domain/entities/customer.entity";
import { CustomerNotFoundError, CustomerPriceListCompanyMismatchError } from "../domain/errors/sales.errors";
import { loadPriceList } from "./price-list-line-guards";

export interface AssignCustomerPriceListInput {
  tenantId: bigint;
  /** The caller — server-derived identity (ADR-008 §6), checked against this operation's permission. */
  userUuid: string;
  customerUuid: string;
  /** `null` clears the Customer's assignment. */
  priceListUuid: string | null;
  updatedBy?: bigint | null;
}

export interface AssignCustomerPriceListDeps {
  repository: ISalesRepository;
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
}

export async function assignCustomerPriceList(
  input: AssignCustomerPriceListInput,
  deps: AssignCustomerPriceListDeps,
): Promise<Customer> {
  await requirePermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, PRICE_LIST_PERMISSIONS.customerAssignPriceList);
  const { repository } = deps;

  const customer = await repository.findCustomerByUuid(input.tenantId, input.customerUuid);
  if (!customer) {
    throw new CustomerNotFoundError(input.customerUuid);
  }

  let priceListId: bigint | null = null;
  if (input.priceListUuid !== null) {
    const priceList = await loadPriceList(repository, input.tenantId, input.priceListUuid);
    if (priceList.companyUuid !== customer.companyUuid) {
      throw new CustomerPriceListCompanyMismatchError(customer.uuid, priceList.uuid);
    }
    priceListId = priceList.id;
  }

  return repository.updateCustomer(input.tenantId, customer.uuid, {
    priceListId,
    updatedBy: input.updatedBy ?? null,
  });
}
