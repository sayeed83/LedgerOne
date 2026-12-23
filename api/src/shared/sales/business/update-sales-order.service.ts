import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import type { IInventoryProductPricingContract } from "../../inventory/module.manifest";
import { SalesOrder } from "../domain/entities/sales-order.entity";
import { SalesOrderStatus } from "../domain/enums/sales-order-status.enum";
import {
  InvalidSalesOrderDeliveryDateError,
  InvalidSalesOrderStatusTransitionError,
  SalesOrderNotFoundError,
} from "../domain/errors/sales.errors";
import { ISalesRepository } from "../domain/interfaces/sales-repository.interface";
import { fromCalendarDate, toCalendarDate } from "./price-list-line-rules";
import { requireSalesOrderPermission, SALES_ORDER_PERMISSIONS } from "./sales-order-authorization";
import { prepareSalesOrderLines, SalesOrderLineInput } from "./sales-order-line-validator";

export interface UpdateSalesOrderInput {
  tenantId: bigint;
  userUuid: string;
  salesOrderUuid: string;
  currencyUuid?: string;
  orderDate?: Date;
  requestedDeliveryDate?: Date;
  notes?: string | null;
  lines?: SalesOrderLineInput[];
  updatedBy?: bigint | null;
}

export async function updateSalesOrder(
  input: UpdateSalesOrderInput,
  deps: {
    repository: ISalesRepository;
    authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
    inventoryProductPricing: IInventoryProductPricingContract;
  },
): Promise<SalesOrder> {
  await requireSalesOrderPermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, SALES_ORDER_PERMISSIONS.edit);

  const existing = await deps.repository.findSalesOrderByUuid(input.tenantId, input.salesOrderUuid);
  if (!existing) {
    throw new SalesOrderNotFoundError(input.salesOrderUuid);
  }
  if (existing.status !== SalesOrderStatus.Draft) {
    throw new InvalidSalesOrderStatusTransitionError(existing.status, "EDIT");
  }

  const orderDate = input.orderDate ? toCalendarDate(input.orderDate) : toCalendarDate(existing.orderDate);
  const requestedDeliveryDate = input.requestedDeliveryDate
    ? toCalendarDate(input.requestedDeliveryDate)
    : toCalendarDate(existing.requestedDeliveryDate);
  if (requestedDeliveryDate < orderDate) {
    throw new InvalidSalesOrderDeliveryDateError(orderDate, requestedDeliveryDate);
  }

  const lines =
    input.lines !== undefined
      ? await prepareSalesOrderLines(
          { tenantId: input.tenantId, companyUuid: existing.companyUuid, lines: input.lines, createdBy: input.updatedBy ?? null },
          deps,
        )
      : undefined;

  return deps.repository.updateSalesOrder(
    input.tenantId,
    existing.uuid,
    {
      currencyUuid: input.currencyUuid,
      orderDate: input.orderDate ? fromCalendarDate(orderDate) : undefined,
      requestedDeliveryDate: input.requestedDeliveryDate ? fromCalendarDate(requestedDeliveryDate) : undefined,
      notes: input.notes,
      updatedBy: input.updatedBy ?? null,
    },
    lines,
  );
}
