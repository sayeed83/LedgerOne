import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import type { IInventoryStockReservationContract } from "../../inventory/module.manifest";
import { GoodsReceipt } from "../domain/entities/goods-receipt.entity";
import { CreateGoodsReceiptLineProps } from "../domain/entities/goods-receipt-line.entity";
import { GoodsReceiptStatus } from "../domain/enums/goods-receipt-status.enum";
import { PurchaseOrderStatus } from "../domain/enums/purchase-order-status.enum";
import {
  GoodsReceiptAlreadyExistsError,
  GoodsReceiptInspectionMismatchError,
  GoodsReceiptNotFoundError,
  GoodsReceiptOrderNotEligibleError,
  GoodsReceiptQuantityExceedsRemainingError,
  GoodsReceiptStockReceiptFailedError,
  InvalidGoodsReceiptLineError,
  InvalidGoodsReceiptStatusTransitionError,
  PurchaseOrderNotFoundError,
} from "../domain/errors/purchase.errors";
import { IClock } from "../domain/interfaces/clock.interface";
import { IPurchaseRepository } from "../domain/interfaces/purchase-repository.interface";
import { ITransactionRunner } from "../domain/interfaces/transaction-runner.interface";
import { GOODS_RECEIPT_PERMISSIONS, requireGoodsReceiptPermission } from "./goods-receipt-authorization";

const QTY_SCALE = 6;
const UNSIGNED_DECIMAL = /^\d+(\.\d+)?$/;

function scaled(value: string): bigint {
  const [whole, fraction = ""] = value.split(".");
  return BigInt(`${whole}${fraction.padEnd(QTY_SCALE, "0").slice(0, QTY_SCALE)}`);
}

function formatQty(value: bigint): string {
  const str = value.toString().padStart(QTY_SCALE + 1, "0");
  const whole = str.slice(0, -QTY_SCALE);
  const fraction = str.slice(-QTY_SCALE).replace(/0+$/, "");
  return fraction ? `${whole}.${fraction}` : whole;
}

const ELIGIBLE_ORDER_STATUSES = new Set<PurchaseOrderStatus>([
  PurchaseOrderStatus.Confirmed,
  PurchaseOrderStatus.PartiallyReceived,
]);

export interface GoodsReceiptLineInput {
  purchaseOrderLineUuid: string;
  quantityReceived: string;
  batchNumber?: string | null;
}

export async function createGoodsReceipt(
  input: {
    tenantId: bigint;
    userUuid: string;
    purchaseOrderUuid: string;
    receiptNumber: string;
    receiptDate: Date;
    notes?: string | null;
    lines: GoodsReceiptLineInput[];
    createdBy?: bigint | null;
  },
  deps: { repository: IPurchaseRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<GoodsReceipt> {
  await requireGoodsReceiptPermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, GOODS_RECEIPT_PERMISSIONS.create);

  if (input.lines.length === 0) {
    throw new InvalidGoodsReceiptLineError("A Goods Receipt must include at least one line item.");
  }

  const order = await deps.repository.findPurchaseOrderByUuid(input.tenantId, input.purchaseOrderUuid);
  if (!order) {
    throw new PurchaseOrderNotFoundError(input.purchaseOrderUuid);
  }
  if (!ELIGIBLE_ORDER_STATUSES.has(order.status)) {
    throw new GoodsReceiptOrderNotEligibleError(order.uuid, order.status);
  }

  const existing = await deps.repository.findGoodsReceiptByNumber(input.tenantId, order.companyUuid, input.receiptNumber);
  if (existing) {
    throw new GoodsReceiptAlreadyExistsError(order.companyUuid, input.receiptNumber);
  }

  const orderLineByUuid = new Map(order.lines.map((l) => [l.uuid, l]));
  const seen = new Set<string>();
  const preparedLines: CreateGoodsReceiptLineProps[] = [];

  for (const item of input.lines) {
    if (seen.has(item.purchaseOrderLineUuid)) {
      throw new InvalidGoodsReceiptLineError(`Duplicate Purchase Order line '${item.purchaseOrderLineUuid}' in Goods Receipt.`);
    }
    seen.add(item.purchaseOrderLineUuid);

    if (!UNSIGNED_DECIMAL.test(item.quantityReceived) || scaled(item.quantityReceived) <= 0n) {
      throw new InvalidGoodsReceiptLineError(`Received quantity '${item.quantityReceived}' must be greater than zero.`);
    }

    const orderLine = orderLineByUuid.get(item.purchaseOrderLineUuid);
    if (!orderLine) {
      throw new InvalidGoodsReceiptLineError(`Purchase Order line '${item.purchaseOrderLineUuid}' does not belong to this order.`);
    }

    const remaining = scaled(orderLine.quantityOrdered) - scaled(orderLine.quantityReceived);
    const requested = scaled(item.quantityReceived);
    if (requested > remaining) {
      throw new GoodsReceiptQuantityExceedsRemainingError(orderLine.uuid, item.quantityReceived, formatQty(remaining));
    }

    preparedLines.push({
      purchaseOrderLineId: orderLine.id,
      productUuid: orderLine.productUuid,
      warehouseUuid: orderLine.warehouseUuid,
      quantityReceived: item.quantityReceived,
      unitCost: orderLine.unitPrice,
      batchNumber: item.batchNumber ?? null,
      createdBy: input.createdBy ?? null,
    });
  }

  return deps.repository.createGoodsReceipt(
    input.tenantId,
    {
      companyUuid: order.companyUuid,
      purchaseOrderId: order.id,
      receiptNumber: input.receiptNumber,
      receiptDate: input.receiptDate,
      notes: input.notes ?? null,
      createdBy: input.createdBy ?? null,
    },
    preparedLines,
  );
}

export async function getGoodsReceipt(
  input: { tenantId: bigint; userUuid: string; goodsReceiptUuid: string },
  deps: { repository: IPurchaseRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<GoodsReceipt> {
  await requireGoodsReceiptPermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, GOODS_RECEIPT_PERMISSIONS.view);
  const receipt = await deps.repository.findGoodsReceiptByUuid(input.tenantId, input.goodsReceiptUuid);
  if (!receipt) {
    throw new GoodsReceiptNotFoundError(input.goodsReceiptUuid);
  }
  return receipt;
}

export async function listGoodsReceiptsByCompany(
  input: { tenantId: bigint; userUuid: string; companyUuid: string; purchaseOrderUuid?: string },
  deps: { repository: IPurchaseRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<GoodsReceipt[]> {
  await requireGoodsReceiptPermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, GOODS_RECEIPT_PERMISSIONS.view);
  if (input.purchaseOrderUuid) {
    const order = await deps.repository.findPurchaseOrderByUuid(input.tenantId, input.purchaseOrderUuid);
    if (!order) {
      throw new PurchaseOrderNotFoundError(input.purchaseOrderUuid);
    }
    return deps.repository.listGoodsReceiptsByPurchaseOrder(input.tenantId, order.id);
  }
  return deps.repository.listGoodsReceiptsByCompany(input.tenantId, input.companyUuid);
}

export interface GoodsReceiptInspectionLineInput {
  goodsReceiptLineUuid: string;
  quantityAccepted: string;
  quantityRejected: string;
  inspectionNotes?: string | null;
}

export async function inspectGoodsReceipt(
  input: {
    tenantId: bigint;
    userUuid: string;
    goodsReceiptUuid: string;
    lines: GoodsReceiptInspectionLineInput[];
    updatedBy?: bigint | null;
  },
  deps: {
    repository: IPurchaseRepository;
    transactionRunner: ITransactionRunner;
    authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
    clock: IClock;
  },
): Promise<GoodsReceipt> {
  await requireGoodsReceiptPermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, GOODS_RECEIPT_PERMISSIONS.inspect);

  const receipt = await deps.repository.findGoodsReceiptByUuid(input.tenantId, input.goodsReceiptUuid);
  if (!receipt) {
    throw new GoodsReceiptNotFoundError(input.goodsReceiptUuid);
  }
  if (receipt.status !== GoodsReceiptStatus.Received) {
    throw new InvalidGoodsReceiptStatusTransitionError(receipt.status, GoodsReceiptStatus.Inspected);
  }

  const inputByUuid = new Map(input.lines.map((l) => [l.goodsReceiptLineUuid, l]));
  for (const line of receipt.lines) {
    const item = inputByUuid.get(line.uuid);
    if (!item) {
      throw new InvalidGoodsReceiptLineError(`Missing inspection result for Goods Receipt line '${line.uuid}'.`);
    }
    if (!UNSIGNED_DECIMAL.test(item.quantityAccepted) || !UNSIGNED_DECIMAL.test(item.quantityRejected)) {
      throw new InvalidGoodsReceiptLineError(`Inspection quantities for line '${line.uuid}' must be non-negative.`);
    }
    const received = scaled(line.quantityReceived);
    const accepted = scaled(item.quantityAccepted);
    const rejected = scaled(item.quantityRejected);
    if (accepted + rejected !== received) {
      throw new GoodsReceiptInspectionMismatchError(line.uuid, formatQty(received), formatQty(accepted + rejected));
    }
  }

  return deps.transactionRunner.run(async (tx) => {
    for (const line of receipt.lines) {
      const item = inputByUuid.get(line.uuid)!;
      await deps.repository.updateGoodsReceiptLineInspection(
        input.tenantId,
        line.uuid,
        item.quantityAccepted,
        item.quantityRejected,
        item.inspectionNotes ?? null,
        tx,
      );
    }
    return deps.repository.updateGoodsReceipt(
      input.tenantId,
      receipt.uuid,
      { status: GoodsReceiptStatus.Inspected, inspectedAt: deps.clock.now(), updatedBy: input.updatedBy ?? null },
      tx,
    );
  });
}

/**
 * Accepts a Goods Receipt (GRC-002, GRC-003, ADR-020):
 * - Direct accept from `RECEIVED` accepts full `quantityReceived` (§57.6);
 * - Accept from `INSPECTED` adds only `quantityAccepted` to sellable Stock;
 * - If all accepted quantities are 0, marks receipt `REJECTED` with no Stock Movement;
 * - Otherwise posts `GOODS_RECEIPT` Stock Receipt movements, increments
 *   `PurchaseOrderLine.quantityReceived`, and updates PO status to `RECEIVED` / `PARTIALLY_RECEIVED`.
 */
export async function acceptGoodsReceipt(
  input: { tenantId: bigint; userUuid: string; goodsReceiptUuid: string; updatedBy?: bigint | null },
  deps: {
    repository: IPurchaseRepository;
    transactionRunner: ITransactionRunner;
    authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
    inventoryStockReservation: IInventoryStockReservationContract;
    clock: IClock;
  },
): Promise<GoodsReceipt> {
  await requireGoodsReceiptPermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, GOODS_RECEIPT_PERMISSIONS.accept);

  const receipt = await deps.repository.findGoodsReceiptByUuid(input.tenantId, input.goodsReceiptUuid);
  if (!receipt) {
    throw new GoodsReceiptNotFoundError(input.goodsReceiptUuid);
  }
  if (receipt.status !== GoodsReceiptStatus.Received && receipt.status !== GoodsReceiptStatus.Inspected) {
    throw new InvalidGoodsReceiptStatusTransitionError(receipt.status, GoodsReceiptStatus.Accepted);
  }

  const order = await deps.repository.findPurchaseOrderById(input.tenantId, receipt.purchaseOrderId);
  if (!order) {
    throw new PurchaseOrderNotFoundError(receipt.purchaseOrderId.toString());
  }
  if (!ELIGIBLE_ORDER_STATUSES.has(order.status)) {
    throw new GoodsReceiptOrderNotEligibleError(order.uuid, order.status);
  }

  const isDirectAccept = receipt.status === GoodsReceiptStatus.Received;
  const orderLineById = new Map(order.lines.map((l) => [l.id, l]));
  const acceptedByReceiptLine = new Map<string, bigint>();
  const updatedPoReceived = new Map<bigint, bigint>();

  let totalAccepted = 0n;
  for (const line of receipt.lines) {
    const qtyAccepted = isDirectAccept ? scaled(line.quantityReceived) : scaled(line.quantityAccepted);
    acceptedByReceiptLine.set(line.uuid, qtyAccepted);
    totalAccepted += qtyAccepted;

    if (qtyAccepted > 0n) {
      const orderLine = orderLineById.get(line.purchaseOrderLineId);
      if (!orderLine) {
        throw new InvalidGoodsReceiptLineError(`Purchase Order line '${line.purchaseOrderLineId.toString()}' was not found.`);
      }
      const remaining = scaled(orderLine.quantityOrdered) - scaled(orderLine.quantityReceived);
      if (qtyAccepted > remaining) {
        throw new GoodsReceiptQuantityExceedsRemainingError(orderLine.uuid, formatQty(qtyAccepted), formatQty(remaining));
      }
      updatedPoReceived.set(orderLine.id, scaled(orderLine.quantityReceived) + qtyAccepted);
    }
  }

  if (totalAccepted === 0n) {
    return deps.repository.updateGoodsReceipt(input.tenantId, receipt.uuid, {
      status: GoodsReceiptStatus.Rejected,
      acceptedAt: deps.clock.now(),
      updatedBy: input.updatedBy ?? null,
    });
  }

  const movements = new Map<string, string>();
  for (const line of receipt.lines) {
    const qtyAccepted = acceptedByReceiptLine.get(line.uuid) ?? 0n;
    if (qtyAccepted <= 0n) continue;

    const result = await deps.inventoryStockReservation.receiveStock({
      tenantId: input.tenantId,
      companyUuid: receipt.companyUuid,
      warehouseUuid: line.warehouseUuid,
      productUuid: line.productUuid,
      quantity: formatQty(qtyAccepted),
      referenceType: "GOODS_RECEIPT",
      referenceUuid: receipt.uuid,
    });
    if (!result.ok) {
      throw new GoodsReceiptStockReceiptFailedError(line.productUuid, line.warehouseUuid, result.reason);
    }
    movements.set(line.uuid, result.stockMovementUuid);
  }

  const allReceived = order.lines.every(
    (line) => (updatedPoReceived.get(line.id) ?? scaled(line.quantityReceived)) >= scaled(line.quantityOrdered),
  );
  const nextOrderStatus = allReceived ? PurchaseOrderStatus.Received : PurchaseOrderStatus.PartiallyReceived;

  return deps.transactionRunner.run(async (tx) => {
    for (const line of receipt.lines) {
      if (isDirectAccept) {
        await deps.repository.updateGoodsReceiptLineInspection(
          input.tenantId,
          line.uuid,
          line.quantityReceived,
          "0",
          null,
          tx,
        );
      }
      const movementUuid = movements.get(line.uuid);
      if (movementUuid) {
        await deps.repository.setGoodsReceiptLineStockMovement(input.tenantId, line.uuid, movementUuid, tx);
      }
    }
    for (const [poLineId, qty] of updatedPoReceived.entries()) {
      await deps.repository.updatePurchaseOrderLineReceived(input.tenantId, poLineId, formatQty(qty), tx);
    }
    await deps.repository.updatePurchaseOrder(
      input.tenantId,
      order.uuid,
      { status: nextOrderStatus, updatedBy: input.updatedBy ?? null },
      undefined,
      tx,
    );
    return deps.repository.updateGoodsReceipt(
      input.tenantId,
      receipt.uuid,
      { status: GoodsReceiptStatus.Accepted, acceptedAt: deps.clock.now(), updatedBy: input.updatedBy ?? null },
      tx,
    );
  });
}
