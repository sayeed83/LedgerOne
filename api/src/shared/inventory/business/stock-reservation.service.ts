// Published Inventory cross-module contract for Sales Order Stock reservation
// and release (00_BUSINESS_RULES.md Ch.38 STK-001/STK-002, Ch.48 SO-001/SO-004,
// ADR-005 §5, ADR-011 §1). Never exposes Inventory entities, internal ids,
// Prisma types, or Inventory error classes across the module boundary.
import { IInventoryRepository } from "../domain/interfaces/inventory-repository.interface";
import { ITransactionRunner } from "../domain/interfaces/transaction-runner.interface";
import { StockMovementType } from "../domain/enums/stock-movement-type.enum";

const SCALE = 6;
const UNSIGNED_DECIMAL = /^\d+(\.\d+)?$/;

function toScaledBigInt(value: string): bigint | null {
  if (!UNSIGNED_DECIMAL.test(value)) {
    return null;
  }
  const [whole, fraction = ""] = value.split(".");
  if (fraction.length > SCALE) {
    return null;
  }
  return BigInt(`${whole}${fraction.padEnd(SCALE, "0")}`);
}

function fromScaledBigInt(value: bigint): string {
  const negative = value < 0n;
  const abs = negative ? -value : value;
  const str = abs.toString().padStart(SCALE + 1, "0");
  const whole = str.slice(0, -SCALE);
  const fraction = str.slice(-SCALE);
  return `${negative ? "-" : ""}${whole}.${fraction}`;
}

export interface StockReservationInput {
  tenantId: bigint;
  companyUuid: string;
  warehouseUuid: string;
  productUuid: string;
  quantity: string;
}

export type StockReservationFailureReason =
  | "INVALID_QUANTITY"
  | "PRODUCT_NOT_FOUND"
  | "COMPANY_MISMATCH"
  | "STOCK_NOT_FOUND"
  | "INSUFFICIENT_STOCK"
  | "RELEASE_EXCEEDS_RESERVED";

export type StockReservationResult =
  | { ok: true }
  | { ok: false; reason: StockReservationFailureReason; available?: string; reserved?: string };

export interface IssueReservedStockInput extends StockReservationInput {
  referenceUuid: string;
}

export type IssueReservedStockResult =
  | { ok: true; stockMovementUuid: string }
  | { ok: false; reason: StockReservationFailureReason; available?: string; reserved?: string };

export interface ReceiveReturnedStockInput extends StockReservationInput {
  referenceUuid: string;
}

export interface ReceiveStockInput extends StockReservationInput {
  referenceType: "SALES_RETURN" | "GOODS_RECEIPT";
  referenceUuid: string;
}

export interface IssueStockInput extends StockReservationInput {
  referenceType: "PURCHASE_RETURN";
  referenceUuid: string;
}

export type ReceiveReturnedStockResult =
  | { ok: true; stockMovementUuid: string }
  | { ok: false; reason: StockReservationFailureReason };

export interface IInventoryStockReservationContract {
  reserveStock(input: StockReservationInput): Promise<StockReservationResult>;
  releaseStock(input: StockReservationInput): Promise<StockReservationResult>;
  issueReservedStock(input: IssueReservedStockInput): Promise<IssueReservedStockResult>;
  issueStock(input: IssueStockInput): Promise<IssueReservedStockResult>;
  receiveReturnedStock(input: ReceiveReturnedStockInput): Promise<ReceiveReturnedStockResult>;
  receiveStock(input: ReceiveStockInput): Promise<ReceiveReturnedStockResult>;
}

export interface StockReservationDeps {
  repository: IInventoryRepository;
  transactionRunner?: ITransactionRunner;
}

export async function reserveStock(
  input: StockReservationInput,
  deps: StockReservationDeps,
): Promise<StockReservationResult> {
  const qty = toScaledBigInt(input.quantity);
  if (qty === null || qty <= 0n) {
    return { ok: false, reason: "INVALID_QUANTITY" };
  }

  const product = await deps.repository.findProductByUuid(input.tenantId, input.productUuid);
  if (!product) {
    return { ok: false, reason: "PRODUCT_NOT_FOUND" };
  }
  if (product.companyUuid !== input.companyUuid) {
    return { ok: false, reason: "COMPANY_MISMATCH" };
  }

  const stock = await deps.repository.findStockByWarehouseAndProduct(input.tenantId, input.warehouseUuid, product.id);
  if (!stock) {
    return { ok: false, reason: "STOCK_NOT_FOUND" };
  }

  const onHand = toScaledBigInt(stock.quantityOnHand) ?? 0n;
  const reserved = toScaledBigInt(stock.quantityReserved) ?? 0n;
  const available = onHand - reserved;
  if (available < qty) {
    return { ok: false, reason: "INSUFFICIENT_STOCK", available: fromScaledBigInt(available) };
  }

  const nextReserved = reserved + qty;
  const nextAvailable = onHand - nextReserved;
  await deps.repository.updateStock(input.tenantId, stock.uuid, {
    quantityReserved: fromScaledBigInt(nextReserved),
    quantityAvailable: fromScaledBigInt(nextAvailable),
  });
  return { ok: true };
}

export async function releaseStock(
  input: StockReservationInput,
  deps: StockReservationDeps,
): Promise<StockReservationResult> {
  const qty = toScaledBigInt(input.quantity);
  if (qty === null || qty <= 0n) {
    return { ok: false, reason: "INVALID_QUANTITY" };
  }

  const product = await deps.repository.findProductByUuid(input.tenantId, input.productUuid);
  if (!product) {
    return { ok: false, reason: "PRODUCT_NOT_FOUND" };
  }
  if (product.companyUuid !== input.companyUuid) {
    return { ok: false, reason: "COMPANY_MISMATCH" };
  }

  const stock = await deps.repository.findStockByWarehouseAndProduct(input.tenantId, input.warehouseUuid, product.id);
  if (!stock) {
    return { ok: false, reason: "STOCK_NOT_FOUND" };
  }

  const onHand = toScaledBigInt(stock.quantityOnHand) ?? 0n;
  const reserved = toScaledBigInt(stock.quantityReserved) ?? 0n;
  if (reserved < qty) {
    return { ok: false, reason: "RELEASE_EXCEEDS_RESERVED", reserved: fromScaledBigInt(reserved) };
  }

  const nextReserved = reserved - qty;
  const nextAvailable = onHand - nextReserved;
  await deps.repository.updateStock(input.tenantId, stock.uuid, {
    quantityReserved: fromScaledBigInt(nextReserved),
    quantityAvailable: fromScaledBigInt(nextAvailable),
  });
  return { ok: true };
}

/**
 * Records an immutable Stock ISSUE movement (Ch.39) for a Delivery dispatch
 * (Ch.49 DLV-002), reducing both `quantityOnHand` and `quantityReserved`
 * while keeping `quantityAvailable = quantityOnHand - quantityReserved` (STK-001).
 */
export async function issueReservedStock(
  input: IssueReservedStockInput,
  deps: StockReservationDeps,
): Promise<IssueReservedStockResult> {
  const qty = toScaledBigInt(input.quantity);
  if (qty === null || qty <= 0n) {
    return { ok: false, reason: "INVALID_QUANTITY" };
  }

  const product = await deps.repository.findProductByUuid(input.tenantId, input.productUuid);
  if (!product) {
    return { ok: false, reason: "PRODUCT_NOT_FOUND" };
  }
  if (product.companyUuid !== input.companyUuid) {
    return { ok: false, reason: "COMPANY_MISMATCH" };
  }

  const stock = await deps.repository.findStockByWarehouseAndProduct(input.tenantId, input.warehouseUuid, product.id);
  if (!stock) {
    return { ok: false, reason: "STOCK_NOT_FOUND" };
  }

  const onHand = toScaledBigInt(stock.quantityOnHand) ?? 0n;
  const reserved = toScaledBigInt(stock.quantityReserved) ?? 0n;
  if (onHand < qty) {
    return { ok: false, reason: "INSUFFICIENT_STOCK", available: fromScaledBigInt(onHand - reserved) };
  }
  if (reserved < qty) {
    return { ok: false, reason: "RELEASE_EXCEEDS_RESERVED", reserved: fromScaledBigInt(reserved) };
  }

  const nextOnHand = onHand - qty;
  const nextReserved = reserved - qty;
  const nextAvailable = nextOnHand - nextReserved;

  const execute = async (tx?: unknown) => {
    const movement = await deps.repository.createStockMovement(
      input.tenantId,
      {
        companyUuid: input.companyUuid,
        productId: product.id,
        sourceWarehouseUuid: input.warehouseUuid,
        destinationWarehouseUuid: null,
        movementType: StockMovementType.Issue,
        quantity: fromScaledBigInt(qty),
        referenceType: "DELIVERY",
        referenceUuid: input.referenceUuid,
        createdBy: null,
      },
      tx,
    );

    await deps.repository.updateStock(
      input.tenantId,
      stock.uuid,
      {
        quantityOnHand: fromScaledBigInt(nextOnHand),
        quantityReserved: fromScaledBigInt(nextReserved),
        quantityAvailable: fromScaledBigInt(nextAvailable),
      },
      tx,
    );

    return { ok: true as const, stockMovementUuid: movement.uuid };
  };

  return deps.transactionRunner ? deps.transactionRunner.run(execute) : execute();
}

/**
 * Records an immutable Stock RECEIPT movement (Ch.39) for either resalable
 * Sales Returns (Ch.52 SRT-002) or accepted Goods Receipts (Ch.57 GRC-002),
 * incrementing `quantityOnHand` and `quantityAvailable = quantityOnHand - quantityReserved`.
 */
export async function receiveStock(
  input: ReceiveStockInput,
  deps: StockReservationDeps,
): Promise<ReceiveReturnedStockResult> {
  const qty = toScaledBigInt(input.quantity);
  if (qty === null || qty <= 0n) {
    return { ok: false, reason: "INVALID_QUANTITY" };
  }

  const product = await deps.repository.findProductByUuid(input.tenantId, input.productUuid);
  if (!product) {
    return { ok: false, reason: "PRODUCT_NOT_FOUND" };
  }
  if (product.companyUuid !== input.companyUuid) {
    return { ok: false, reason: "COMPANY_MISMATCH" };
  }

  const stock = await deps.repository.findStockByWarehouseAndProduct(input.tenantId, input.warehouseUuid, product.id);
  if (!stock) {
    return { ok: false, reason: "STOCK_NOT_FOUND" };
  }

  const onHand = toScaledBigInt(stock.quantityOnHand) ?? 0n;
  const reserved = toScaledBigInt(stock.quantityReserved) ?? 0n;
  const nextOnHand = onHand + qty;
  const nextAvailable = nextOnHand - reserved;

  const execute = async (tx?: unknown) => {
    const movement = await deps.repository.createStockMovement(
      input.tenantId,
      {
        companyUuid: input.companyUuid,
        productId: product.id,
        sourceWarehouseUuid: null,
        destinationWarehouseUuid: input.warehouseUuid,
        movementType: StockMovementType.Receipt,
        quantity: fromScaledBigInt(qty),
        referenceType: input.referenceType,
        referenceUuid: input.referenceUuid,
        createdBy: null,
      },
      tx,
    );

    await deps.repository.updateStock(
      input.tenantId,
      stock.uuid,
      {
        quantityOnHand: fromScaledBigInt(nextOnHand),
        quantityAvailable: fromScaledBigInt(nextAvailable),
      },
      tx,
    );

    return { ok: true as const, stockMovementUuid: movement.uuid };
  };

  return deps.transactionRunner ? deps.transactionRunner.run(execute) : execute();
}

export async function receiveReturnedStock(
  input: ReceiveReturnedStockInput,
  deps: StockReservationDeps,
): Promise<ReceiveReturnedStockResult> {
  return receiveStock({ ...input, referenceType: "SALES_RETURN" }, deps);
}

/**
 * Records an immutable Stock ISSUE movement (Ch.39) for unreserved on-hand
 * inventory returned to a Vendor (Ch.60 PRT-002), decrementing
 * `quantityOnHand` and `quantityAvailable` while preserving `quantityReserved`.
 */
export async function issueStock(
  input: IssueStockInput,
  deps: StockReservationDeps,
): Promise<IssueReservedStockResult> {
  const qty = toScaledBigInt(input.quantity);
  if (qty === null || qty <= 0n) {
    return { ok: false, reason: "INVALID_QUANTITY" };
  }

  const product = await deps.repository.findProductByUuid(input.tenantId, input.productUuid);
  if (!product) {
    return { ok: false, reason: "PRODUCT_NOT_FOUND" };
  }
  if (product.companyUuid !== input.companyUuid) {
    return { ok: false, reason: "COMPANY_MISMATCH" };
  }

  const stock = await deps.repository.findStockByWarehouseAndProduct(input.tenantId, input.warehouseUuid, product.id);
  if (!stock) {
    return { ok: false, reason: "STOCK_NOT_FOUND" };
  }

  const onHand = toScaledBigInt(stock.quantityOnHand) ?? 0n;
  const reserved = toScaledBigInt(stock.quantityReserved) ?? 0n;
  const available = onHand - reserved;
  if (available < qty) {
    return { ok: false, reason: "INSUFFICIENT_STOCK", available: fromScaledBigInt(available) };
  }

  const nextOnHand = onHand - qty;
  const nextAvailable = nextOnHand - reserved;

  const execute = async (tx?: unknown) => {
    const movement = await deps.repository.createStockMovement(
      input.tenantId,
      {
        companyUuid: input.companyUuid,
        productId: product.id,
        sourceWarehouseUuid: input.warehouseUuid,
        destinationWarehouseUuid: null,
        movementType: StockMovementType.Issue,
        quantity: fromScaledBigInt(qty),
        referenceType: input.referenceType,
        referenceUuid: input.referenceUuid,
        createdBy: null,
      },
      tx,
    );

    await deps.repository.updateStock(
      input.tenantId,
      stock.uuid,
      {
        quantityOnHand: fromScaledBigInt(nextOnHand),
        quantityAvailable: fromScaledBigInt(nextAvailable),
      },
      tx,
    );

    return { ok: true as const, stockMovementUuid: movement.uuid };
  };

  return deps.transactionRunner ? deps.transactionRunner.run(execute) : execute();
}
