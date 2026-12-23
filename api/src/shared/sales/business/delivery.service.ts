import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import type { IInventoryStockReservationContract } from "../../inventory/module.manifest";
import { Delivery } from "../domain/entities/delivery.entity";
import { CreateDeliveryLineProps } from "../domain/entities/delivery-line.entity";
import { DeliveryStatus } from "../domain/enums/delivery-status.enum";
import { SalesOrderStatus } from "../domain/enums/sales-order-status.enum";
import {
  DeliveryAlreadyExistsError,
  DeliveryNotFoundError,
  DeliveryOrderNotEligibleError,
  DeliveryQuantityExceedsRemainingError,
  DeliveryStockIssueFailedError,
  InvalidDeliveryLineError,
  InvalidDeliveryStatusTransitionError,
  SalesOrderNotFoundError,
} from "../domain/errors/sales.errors";
import { ISalesRepository } from "../domain/interfaces/sales-repository.interface";
import { ITransactionRunner } from "../domain/interfaces/transaction-runner.interface";
import { fromCalendarDate, isNonNegativeDecimalString, toCalendarDate } from "./price-list-line-rules";
import { DELIVERY_PERMISSIONS, requireDeliveryPermission } from "./delivery-authorization";

const QTY_SCALE = 6;

function qtyScaled(value: string): bigint {
  const [whole, fraction = ""] = value.split(".");
  return BigInt(`${whole}${fraction.padEnd(QTY_SCALE, "0").slice(0, QTY_SCALE)}`);
}

function formatQty(value: bigint): string {
  const str = value.toString().padStart(QTY_SCALE + 1, "0");
  const whole = str.slice(0, -QTY_SCALE);
  const fraction = str.slice(-QTY_SCALE).replace(/0+$/, "");
  return fraction ? `${whole}.${fraction}` : whole;
}

const ELIGIBLE_ORDER_STATUSES = new Set<SalesOrderStatus>([
  SalesOrderStatus.Confirmed,
  SalesOrderStatus.PartiallyDelivered,
]);

export interface DeliveryLineInput {
  salesOrderLineUuid: string;
  quantity: string;
}

export interface CreateDeliveryInput {
  tenantId: bigint;
  userUuid: string;
  salesOrderUuid: string;
  deliveryNumber: string;
  deliveryDate: Date;
  shippingAddress?: string | null;
  carrierName?: string | null;
  trackingNumber?: string | null;
  notes?: string | null;
  lines: DeliveryLineInput[];
  createdBy?: bigint | null;
}

export async function createDelivery(
  input: CreateDeliveryInput,
  deps: { repository: ISalesRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<Delivery> {
  await requireDeliveryPermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, DELIVERY_PERMISSIONS.create);

  if (input.lines.length === 0) {
    throw new InvalidDeliveryLineError("A Delivery must include at least one line item.");
  }

  const order = await deps.repository.findSalesOrderByUuid(input.tenantId, input.salesOrderUuid);
  if (!order) {
    throw new SalesOrderNotFoundError(input.salesOrderUuid);
  }
  if (!ELIGIBLE_ORDER_STATUSES.has(order.status)) {
    throw new DeliveryOrderNotEligibleError(order.uuid, order.status);
  }

  const existing = await deps.repository.findDeliveryByNumber(input.tenantId, order.companyUuid, input.deliveryNumber);
  if (existing) {
    throw new DeliveryAlreadyExistsError(order.companyUuid, input.deliveryNumber);
  }

  const orderLineByUuid = new Map(order.lines.map((line) => [line.uuid, line]));
  const preparedLines: CreateDeliveryLineProps[] = [];
  const seen = new Set<string>();

  for (const item of input.lines) {
    if (seen.has(item.salesOrderLineUuid)) {
      throw new InvalidDeliveryLineError(`Duplicate Sales Order line '${item.salesOrderLineUuid}' in Delivery.`);
    }
    seen.add(item.salesOrderLineUuid);

    if (!isNonNegativeDecimalString(item.quantity) || qtyScaled(item.quantity) <= 0n) {
      throw new InvalidDeliveryLineError(`Delivery line quantity '${item.quantity}' must be greater than zero.`);
    }

    const orderLine = orderLineByUuid.get(item.salesOrderLineUuid);
    if (!orderLine) {
      throw new InvalidDeliveryLineError(`Sales Order line '${item.salesOrderLineUuid}' does not belong to this order.`);
    }

    const remaining = qtyScaled(orderLine.quantityOrdered) - qtyScaled(orderLine.quantityDelivered);
    const requested = qtyScaled(item.quantity);
    if (requested > remaining) {
      throw new DeliveryQuantityExceedsRemainingError(orderLine.uuid, item.quantity, formatQty(remaining));
    }

    preparedLines.push({
      salesOrderLineId: orderLine.id,
      productUuid: orderLine.productUuid,
      warehouseUuid: orderLine.warehouseUuid,
      quantity: item.quantity,
      createdBy: input.createdBy ?? null,
    });
  }

  return deps.repository.createDelivery(
    input.tenantId,
    {
      companyUuid: order.companyUuid,
      salesOrderId: order.id,
      deliveryNumber: input.deliveryNumber,
      deliveryDate: fromCalendarDate(toCalendarDate(input.deliveryDate)),
      shippingAddress: input.shippingAddress ?? null,
      carrierName: input.carrierName ?? null,
      trackingNumber: input.trackingNumber ?? null,
      notes: input.notes ?? null,
      createdBy: input.createdBy ?? null,
    },
    preparedLines,
  );
}

export async function getDelivery(
  input: { tenantId: bigint; userUuid: string; deliveryUuid: string },
  deps: { repository: ISalesRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<Delivery> {
  await requireDeliveryPermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, DELIVERY_PERMISSIONS.view);
  const delivery = await deps.repository.findDeliveryByUuid(input.tenantId, input.deliveryUuid);
  if (!delivery) {
    throw new DeliveryNotFoundError(input.deliveryUuid);
  }
  return delivery;
}

export async function listDeliveriesByCompany(
  input: { tenantId: bigint; userUuid: string; companyUuid: string; salesOrderUuid?: string },
  deps: { repository: ISalesRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<Delivery[]> {
  await requireDeliveryPermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, DELIVERY_PERMISSIONS.view);
  if (input.salesOrderUuid) {
    const order = await deps.repository.findSalesOrderByUuid(input.tenantId, input.salesOrderUuid);
    if (!order) {
      throw new SalesOrderNotFoundError(input.salesOrderUuid);
    }
    return deps.repository.listDeliveriesBySalesOrder(input.tenantId, order.id);
  }
  return deps.repository.listDeliveriesByCompany(input.tenantId, input.companyUuid);
}

/**
 * Dispatches a Prepared Delivery (DLV-001/DLV-002/DLV-003, SO-003, ADR-012 §3):
 * - validates remaining undelivered quantities on the Sales Order;
 * - issues reserved Stock in Inventory (creating immutable Stock ISSUE Movements);
 * - stores `stockMovementUuid` on each DeliveryLine, increments `SalesOrderLine.quantityDelivered`,
 *   and sets Sales Order status to `DELIVERED` or `PARTIALLY_DELIVERED`.
 */
export async function dispatchDelivery(
  input: { tenantId: bigint; userUuid: string; deliveryUuid: string; updatedBy?: bigint | null },
  deps: {
    repository: ISalesRepository;
    transactionRunner: ITransactionRunner;
    authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
    inventoryStockReservation: IInventoryStockReservationContract;
  },
): Promise<Delivery> {
  await requireDeliveryPermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, DELIVERY_PERMISSIONS.dispatch);

  const delivery = await deps.repository.findDeliveryByUuid(input.tenantId, input.deliveryUuid);
  if (!delivery) {
    throw new DeliveryNotFoundError(input.deliveryUuid);
  }
  if (delivery.status !== DeliveryStatus.Prepared) {
    throw new InvalidDeliveryStatusTransitionError(delivery.status, DeliveryStatus.Dispatched);
  }

  const order = await deps.repository.findSalesOrderById(input.tenantId, delivery.salesOrderId);
  if (!order) {
    throw new SalesOrderNotFoundError(delivery.salesOrderId.toString());
  }
  if (!ELIGIBLE_ORDER_STATUSES.has(order.status)) {
    throw new DeliveryOrderNotEligibleError(order.uuid, order.status);
  }

  const orderLineById = new Map(order.lines.map((line) => [line.id, line]));
  const updatedDelivered = new Map<bigint, bigint>();

  for (const line of delivery.lines) {
    const orderLine = orderLineById.get(line.salesOrderLineId);
    if (!orderLine) {
      throw new InvalidDeliveryLineError(`Sales Order line '${line.salesOrderLineId.toString()}' was not found.`);
    }
    const ordered = qtyScaled(orderLine.quantityOrdered);
    const currentDelivered = qtyScaled(orderLine.quantityDelivered);
    const remaining = ordered - currentDelivered;
    const requested = qtyScaled(line.quantity);
    if (requested > remaining) {
      throw new DeliveryQuantityExceedsRemainingError(orderLine.uuid, line.quantity, formatQty(remaining));
    }
    updatedDelivered.set(orderLine.id, currentDelivered + requested);
  }

  const movements: Array<{ deliveryLineUuid: string; stockMovementUuid: string }> = [];
  for (const line of delivery.lines) {
    const result = await deps.inventoryStockReservation.issueReservedStock({
      tenantId: input.tenantId,
      companyUuid: delivery.companyUuid,
      warehouseUuid: line.warehouseUuid,
      productUuid: line.productUuid,
      quantity: line.quantity,
      referenceUuid: delivery.uuid,
    });
    if (!result.ok) {
      throw new DeliveryStockIssueFailedError(line.productUuid, line.warehouseUuid, result.reason);
    }
    movements.push({ deliveryLineUuid: line.uuid, stockMovementUuid: result.stockMovementUuid });
  }

  const allDelivered = order.lines.every((orderLine) => {
    const nextDelivered = updatedDelivered.get(orderLine.id) ?? qtyScaled(orderLine.quantityDelivered);
    return nextDelivered >= qtyScaled(orderLine.quantityOrdered);
  });
  const nextOrderStatus = allDelivered ? SalesOrderStatus.Delivered : SalesOrderStatus.PartiallyDelivered;

  return deps.transactionRunner.run(async (tx) => {
    for (const item of movements) {
      await deps.repository.setDeliveryLineStockMovement(input.tenantId, item.deliveryLineUuid, item.stockMovementUuid, tx);
    }
    for (const [lineId, nextQty] of updatedDelivered.entries()) {
      await deps.repository.updateSalesOrderLineDelivered(input.tenantId, lineId, formatQty(nextQty), tx);
    }
    await deps.repository.updateSalesOrder(
      input.tenantId,
      order.uuid,
      { status: nextOrderStatus, updatedBy: input.updatedBy ?? null },
      undefined,
      tx,
    );
    return deps.repository.updateDelivery(
      input.tenantId,
      delivery.uuid,
      { status: DeliveryStatus.Dispatched, updatedBy: input.updatedBy ?? null },
      tx,
    );
  });
}

export async function markDeliveryDelivered(
  input: { tenantId: bigint; userUuid: string; deliveryUuid: string; updatedBy?: bigint | null },
  deps: { repository: ISalesRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<Delivery> {
  await requireDeliveryPermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, DELIVERY_PERMISSIONS.complete);

  const delivery = await deps.repository.findDeliveryByUuid(input.tenantId, input.deliveryUuid);
  if (!delivery) {
    throw new DeliveryNotFoundError(input.deliveryUuid);
  }
  if (delivery.status !== DeliveryStatus.Dispatched) {
    throw new InvalidDeliveryStatusTransitionError(delivery.status, DeliveryStatus.Delivered);
  }

  return deps.repository.updateDelivery(input.tenantId, delivery.uuid, {
    status: DeliveryStatus.Delivered,
    updatedBy: input.updatedBy ?? null,
  });
}
