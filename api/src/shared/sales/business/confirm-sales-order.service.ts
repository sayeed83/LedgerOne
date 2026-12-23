import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import type { IInventoryStockReservationContract } from "../../inventory/module.manifest";
import { SalesOrder } from "../domain/entities/sales-order.entity";
import { SalesOrderStatus } from "../domain/enums/sales-order-status.enum";
import {
  CreditLimitExceededError,
  CustomerNotFoundError,
  InvalidSalesOrderStatusTransitionError,
  SalesOrderNotFoundError,
  StockReservationFailedError,
} from "../domain/errors/sales.errors";
import { ISalesRepository } from "../domain/interfaces/sales-repository.interface";
import { requireSalesOrderPermission, SALES_ORDER_PERMISSIONS } from "./sales-order-authorization";
import { computeOrderTotalScaled, creditLimitScaled, formatOrderTotal } from "./sales-order-line-validator";

export interface ConfirmSalesOrderInput {
  tenantId: bigint;
  userUuid: string;
  salesOrderUuid: string;
  allowCreditOverride?: boolean;
  updatedBy?: bigint | null;
}

export interface ConfirmSalesOrderDeps {
  repository: ISalesRepository;
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
  inventoryStockReservation: IInventoryStockReservationContract;
}

/**
 * Confirms a Draft Sales Order (SO-001/SO-002, ADR-011 §4):
 * - validates Customer credit limit (requires `sales.sales_order.override_credit` when exceeded and overridden);
 * - reserves ordered quantity per line in Inventory; compensates already-reserved lines if a later line fails.
 */
export async function confirmSalesOrder(
  input: ConfirmSalesOrderInput,
  deps: ConfirmSalesOrderDeps,
): Promise<SalesOrder> {
  await requireSalesOrderPermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, SALES_ORDER_PERMISSIONS.confirm);

  const order = await deps.repository.findSalesOrderByUuid(input.tenantId, input.salesOrderUuid);
  if (!order) {
    throw new SalesOrderNotFoundError(input.salesOrderUuid);
  }
  if (order.status !== SalesOrderStatus.Draft) {
    throw new InvalidSalesOrderStatusTransitionError(order.status, SalesOrderStatus.Confirmed);
  }

  const customers = await deps.repository.listCustomersByCompany(input.tenantId, order.companyUuid);
  const customer = customers.find((c) => c.id === order.customerId);
  if (!customer) {
    throw new CustomerNotFoundError(order.customerId.toString());
  }

  const orderTotal = computeOrderTotalScaled(order.lines);
  const limit = creditLimitScaled(customer.creditLimit);
  if (orderTotal > limit) {
    if (!input.allowCreditOverride) {
      throw new CreditLimitExceededError(formatOrderTotal(orderTotal), customer.creditLimit);
    }
    await requireSalesOrderPermission(
      deps.authorizationPermissionCheck,
      input.tenantId,
      input.userUuid,
      SALES_ORDER_PERMISSIONS.overrideCredit,
    );
  }

  const reserved: Array<{ warehouseUuid: string; productUuid: string; quantity: string }> = [];
  for (const line of order.lines) {
    const result = await deps.inventoryStockReservation.reserveStock({
      tenantId: input.tenantId,
      companyUuid: order.companyUuid,
      warehouseUuid: line.warehouseUuid,
      productUuid: line.productUuid,
      quantity: line.quantityOrdered,
    });
    if (!result.ok) {
      // Compensate any earlier lines reserved during this confirmation attempt.
      for (const prev of reserved) {
        await deps.inventoryStockReservation.releaseStock({
          tenantId: input.tenantId,
          companyUuid: order.companyUuid,
          warehouseUuid: prev.warehouseUuid,
          productUuid: prev.productUuid,
          quantity: prev.quantity,
        });
      }
      throw new StockReservationFailedError(line.productUuid, line.warehouseUuid, result.reason);
    }
    reserved.push({
      warehouseUuid: line.warehouseUuid,
      productUuid: line.productUuid,
      quantity: line.quantityOrdered,
    });
  }

  return deps.repository.updateSalesOrder(input.tenantId, order.uuid, {
    status: SalesOrderStatus.Confirmed,
    updatedBy: input.updatedBy ?? null,
  });
}
