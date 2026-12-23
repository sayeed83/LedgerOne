import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import type { IInventoryProductPricingContract } from "../../inventory/module.manifest";
import type { IOrganizationCompanyTimeZoneContract } from "../../organization/module.manifest";
import { SalesOrder } from "../domain/entities/sales-order.entity";
import {
  CompanyNotFoundError,
  CustomerNotFoundError,
  InvalidSalesOrderDeliveryDateError,
  SalesOrderAlreadyExistsError,
  SalesOrderCustomerCompanyMismatchError,
} from "../domain/errors/sales.errors";
import { ISalesRepository } from "../domain/interfaces/sales-repository.interface";
import { fromCalendarDate, toCalendarDate } from "./price-list-line-rules";
import { requireSalesOrderPermission, SALES_ORDER_PERMISSIONS } from "./sales-order-authorization";
import { prepareSalesOrderLines, SalesOrderLineInput } from "./sales-order-line-validator";

export interface CreateSalesOrderInput {
  tenantId: bigint;
  userUuid: string;
  companyUuid: string;
  customerUuid: string;
  orderNumber: string;
  currencyUuid: string;
  orderDate: Date;
  requestedDeliveryDate: Date;
  notes?: string | null;
  lines: SalesOrderLineInput[];
  createdBy?: bigint | null;
}

export interface CreateSalesOrderDeps {
  repository: ISalesRepository;
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
  inventoryProductPricing: IInventoryProductPricingContract;
  organizationCompanyTimeZone: IOrganizationCompanyTimeZoneContract;
}

export async function createSalesOrder(input: CreateSalesOrderInput, deps: CreateSalesOrderDeps): Promise<SalesOrder> {
  await requireSalesOrderPermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, SALES_ORDER_PERMISSIONS.create);

  const orderDate = toCalendarDate(input.orderDate);
  const requestedDeliveryDate = toCalendarDate(input.requestedDeliveryDate);
  if (requestedDeliveryDate < orderDate) {
    throw new InvalidSalesOrderDeliveryDateError(orderDate, requestedDeliveryDate);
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
    throw new SalesOrderCustomerCompanyMismatchError(input.customerUuid, input.companyUuid);
  }

  const existing = await deps.repository.findSalesOrderByNumber(input.tenantId, input.companyUuid, input.orderNumber);
  if (existing) {
    throw new SalesOrderAlreadyExistsError(input.companyUuid, input.orderNumber);
  }

  const lines = await prepareSalesOrderLines(
    { tenantId: input.tenantId, companyUuid: input.companyUuid, lines: input.lines, createdBy: input.createdBy ?? null },
    deps,
  );

  return deps.repository.createSalesOrder(
    input.tenantId,
    {
      companyUuid: input.companyUuid,
      customerId: customer.id,
      orderNumber: input.orderNumber,
      currencyUuid: input.currencyUuid,
      orderDate: fromCalendarDate(orderDate),
      requestedDeliveryDate: fromCalendarDate(requestedDeliveryDate),
      notes: input.notes ?? null,
      createdBy: input.createdBy ?? null,
    },
    lines,
  );
}
