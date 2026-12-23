import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { SalesOrder } from "../domain/entities/sales-order.entity";
import { SalesOrderNotFoundError } from "../domain/errors/sales.errors";
import { ISalesRepository } from "../domain/interfaces/sales-repository.interface";
import { requireSalesOrderPermission, SALES_ORDER_PERMISSIONS } from "./sales-order-authorization";

export async function getSalesOrder(
  input: { tenantId: bigint; userUuid: string; salesOrderUuid: string },
  deps: { repository: ISalesRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<SalesOrder> {
  await requireSalesOrderPermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, SALES_ORDER_PERMISSIONS.view);
  const order = await deps.repository.findSalesOrderByUuid(input.tenantId, input.salesOrderUuid);
  if (!order) {
    throw new SalesOrderNotFoundError(input.salesOrderUuid);
  }
  return order;
}

export async function listSalesOrdersByCompany(
  input: { tenantId: bigint; userUuid: string; companyUuid: string },
  deps: { repository: ISalesRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<SalesOrder[]> {
  await requireSalesOrderPermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, SALES_ORDER_PERMISSIONS.view);
  return deps.repository.listSalesOrdersByCompany(input.tenantId, input.companyUuid);
}
