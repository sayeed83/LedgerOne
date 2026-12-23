import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import type { IInventoryStockReservationContract } from "../../inventory/module.manifest";
import { SalesOrder } from "../domain/entities/sales-order.entity";
import { SalesOrderStatus } from "../domain/enums/sales-order-status.enum";
import {
  InvalidSalesOrderStatusTransitionError,
  SalesOrderNotFoundError,
  StockReservationFailedError,
} from "../domain/errors/sales.errors";
import { ISalesRepository } from "../domain/interfaces/sales-repository.interface";
import { compareDecimalStrings } from "./price-list-line-rules";
import { requireSalesOrderPermission, SALES_ORDER_PERMISSIONS } from "./sales-order-authorization";
import { subtractQuantities } from "./sales-order-line-validator";

export interface CancelSalesOrderInput {
  tenantId: bigint;
  userUuid: string;
  salesOrderUuid: string;
  updatedBy?: bigint | null;
}

export interface CancelSalesOrderDeps {
  repository: ISalesRepository;
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
  inventoryStockReservation: IInventoryStockReservationContract;
}

const CANCELLABLE = new Set<SalesOrderStatus>([
  SalesOrderStatus.Draft,
  SalesOrderStatus.Confirmed,
  SalesOrderStatus.PartiallyDelivered,
]);

/**
 * Cancels a Draft, Confirmed, or Partially Delivered Sales Order (SO-004, §48.12):
 * releases remaining unfulfilled quantity (`quantityOrdered - quantityDelivered`)
 * immediately for Confirmed / Partially Delivered orders.
 */
export async function cancelSalesOrder(
  input: CancelSalesOrderInput,
  deps: CancelSalesOrderDeps,
): Promise<SalesOrder> {
  await requireSalesOrderPermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, SALES_ORDER_PERMISSIONS.cancel);

  const order = await deps.repository.findSalesOrderByUuid(input.tenantId, input.salesOrderUuid);
  if (!order) {
    throw new SalesOrderNotFoundError(input.salesOrderUuid);
  }
  if (!CANCELLABLE.has(order.status)) {
    throw new InvalidSalesOrderStatusTransitionError(order.status, SalesOrderStatus.Cancelled);
  }

  if (order.status === SalesOrderStatus.Confirmed || order.status === SalesOrderStatus.PartiallyDelivered) {
    for (const line of order.lines) {
      const remaining = subtractQuantities(line.quantityOrdered, line.quantityDelivered);
      if (compareDecimalStrings(remaining, "0") <= 0) {
        continue;
      }
      const result = await deps.inventoryStockReservation.releaseStock({
        tenantId: input.tenantId,
        companyUuid: order.companyUuid,
        warehouseUuid: line.warehouseUuid,
        productUuid: line.productUuid,
        quantity: remaining,
      });
      if (!result.ok) {
        throw new StockReservationFailedError(line.productUuid, line.warehouseUuid, result.reason);
      }
    }
  }

  return deps.repository.updateSalesOrder(input.tenantId, order.uuid, {
    status: SalesOrderStatus.Cancelled,
    updatedBy: input.updatedBy ?? null,
  });
}
