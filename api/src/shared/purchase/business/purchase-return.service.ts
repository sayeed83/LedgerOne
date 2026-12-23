import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import type { IInventoryStockReservationContract } from "../../inventory/module.manifest";
import { PurchaseReturn } from "../domain/entities/purchase-return.entity";
import { CreatePurchaseReturnLineProps } from "../domain/entities/purchase-return-line.entity";
import { DebitNoteReason } from "../domain/enums/debit-note-reason.enum";
import { GoodsReceiptStatus } from "../domain/enums/goods-receipt-status.enum";
import { PurchaseInvoiceStatus } from "../domain/enums/purchase-invoice-status.enum";
import { PurchaseReturnReason } from "../domain/enums/purchase-return-reason.enum";
import { PurchaseReturnStatus } from "../domain/enums/purchase-return-status.enum";
import {
  DebitNoteAlreadyExistsError,
  DebitNoteExceedsInvoiceBalanceError,
  GoodsReceiptNotFoundError,
  InvalidPurchaseReturnLineError,
  InvalidPurchaseReturnStatusTransitionError,
  PurchaseInvoiceNotFoundError,
  PurchaseReturnAlreadyExistsError,
  PurchaseReturnInvoiceRequiredError,
  PurchaseReturnNotFoundError,
  PurchaseReturnQuantityExceedsRemainingError,
  PurchaseReturnReceiptNotEligibleError,
  PurchaseReturnStockIssueFailedError,
} from "../domain/errors/purchase.errors";
import { IClock } from "../domain/interfaces/clock.interface";
import { IPurchaseRepository } from "../domain/interfaces/purchase-repository.interface";
import { ITransactionRunner } from "../domain/interfaces/transaction-runner.interface";
import { PURCHASE_RETURN_PERMISSIONS, requirePurchaseReturnPermission } from "./purchase-return-authorization";

const QTY_SCALE = 6;
const MONEY_SCALE = 4;
const RATE_SCALE = 4;
const UNSIGNED_DECIMAL = /^\d+(\.\d+)?$/;

function scaled(value: string, scale: number): bigint {
  const [whole, fraction = ""] = value.split(".");
  return BigInt(`${whole}${fraction.padEnd(scale, "0").slice(0, scale)}`);
}

function divRoundHalfUp(numerator: bigint, denominator: bigint): bigint {
  const quotient = numerator / denominator;
  const remainder = numerator % denominator;
  return remainder * 2n >= denominator ? quotient + 1n : quotient;
}

function formatMoney(value: bigint): string {
  const str = value.toString().padStart(MONEY_SCALE + 1, "0");
  return `${str.slice(0, -MONEY_SCALE)}.${str.slice(-MONEY_SCALE)}`;
}

function formatQty(value: bigint): string {
  const str = value.toString().padStart(QTY_SCALE + 1, "0");
  const whole = str.slice(0, -QTY_SCALE);
  const fraction = str.slice(-QTY_SCALE).replace(/0+$/, "");
  return fraction ? `${whole}.${fraction}` : whole;
}

function toUtcMidnight(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

const ELIGIBLE_INVOICE_STATUSES = new Set<PurchaseInvoiceStatus>([
  PurchaseInvoiceStatus.Posted,
  PurchaseInvoiceStatus.PartiallyPaid,
]);

export interface PurchaseReturnLineInput {
  goodsReceiptLineUuid: string;
  quantityReturned: string;
  lineNotes?: string | null;
}

export interface CreatePurchaseReturnInput {
  tenantId: bigint;
  userUuid: string;
  goodsReceiptUuid: string;
  purchaseInvoiceUuid?: string | null;
  returnNumber: string;
  returnDate: Date;
  reason: PurchaseReturnReason;
  notes?: string | null;
  lines: PurchaseReturnLineInput[];
  createdBy?: bigint | null;
}

/**
 * Initiates a Purchase Return against an Accepted Goods Receipt (PRT-001, ADR-023):
 * - enforces returned quantity <= original received quantity net of prior returns;
 * - captures original `unitCost` from `GoodsReceiptLine` (PRT-002).
 */
export async function createPurchaseReturn(
  input: CreatePurchaseReturnInput,
  deps: { repository: IPurchaseRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<PurchaseReturn> {
  await requirePurchaseReturnPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PURCHASE_RETURN_PERMISSIONS.create,
  );

  if (input.lines.length === 0) {
    throw new InvalidPurchaseReturnLineError("A Purchase Return must include at least one line item.");
  }

  const receipt = await deps.repository.findGoodsReceiptByUuid(input.tenantId, input.goodsReceiptUuid);
  if (!receipt) {
    throw new GoodsReceiptNotFoundError(input.goodsReceiptUuid);
  }
  if (receipt.status !== GoodsReceiptStatus.Accepted) {
    throw new PurchaseReturnReceiptNotEligibleError(receipt.uuid, receipt.status);
  }

  const order = await deps.repository.findPurchaseOrderById(input.tenantId, receipt.purchaseOrderId);
  if (!order) {
    throw new InvalidPurchaseReturnLineError(`Purchase Order for Goods Receipt '${receipt.uuid}' was not found.`);
  }

  let purchaseInvoiceId: bigint | null = null;
  if (input.purchaseInvoiceUuid) {
    const invoice = await deps.repository.findPurchaseInvoiceByUuid(input.tenantId, input.purchaseInvoiceUuid);
    if (!invoice) {
      throw new PurchaseInvoiceNotFoundError(input.purchaseInvoiceUuid);
    }
    if (!ELIGIBLE_INVOICE_STATUSES.has(invoice.status)) {
      throw new PurchaseReturnInvoiceRequiredError(input.returnNumber);
    }
    if (invoice.purchaseOrderId !== order.id) {
      throw new InvalidPurchaseReturnLineError("Selected Purchase Invoice does not belong to the same Purchase Order.");
    }
    purchaseInvoiceId = invoice.id;
  }

  const existing = await deps.repository.findPurchaseReturnByNumber(input.tenantId, receipt.companyUuid, input.returnNumber);
  if (existing) {
    throw new PurchaseReturnAlreadyExistsError(receipt.companyUuid, input.returnNumber);
  }

  const priorReturns = await deps.repository.listPurchaseReturnsByGoodsReceipt(input.tenantId, receipt.id);
  const returnedByLineId = new Map<bigint, bigint>();
  for (const prior of priorReturns) {
    for (const line of prior.lines) {
      returnedByLineId.set(
        line.goodsReceiptLineId,
        (returnedByLineId.get(line.goodsReceiptLineId) ?? 0n) + scaled(line.quantityReturned, QTY_SCALE),
      );
    }
  }

  const receiptLineByUuid = new Map(receipt.lines.map((l) => [l.uuid, l]));
  const seen = new Set<string>();
  const preparedLines: CreatePurchaseReturnLineProps[] = [];

  for (const item of input.lines) {
    if (seen.has(item.goodsReceiptLineUuid)) {
      throw new InvalidPurchaseReturnLineError(`Duplicate Goods Receipt line '${item.goodsReceiptLineUuid}'.`);
    }
    seen.add(item.goodsReceiptLineUuid);

    if (!UNSIGNED_DECIMAL.test(item.quantityReturned) || scaled(item.quantityReturned, QTY_SCALE) <= 0n) {
      throw new InvalidPurchaseReturnLineError(`Returned quantity '${item.quantityReturned}' must be greater than zero.`);
    }

    const grnLine = receiptLineByUuid.get(item.goodsReceiptLineUuid);
    if (!grnLine) {
      throw new InvalidPurchaseReturnLineError(
        `Goods Receipt line '${item.goodsReceiptLineUuid}' does not belong to this Goods Receipt.`,
      );
    }

    const received = scaled(grnLine.quantityReceived, QTY_SCALE);
    const alreadyReturned = returnedByLineId.get(grnLine.id) ?? 0n;
    const remaining = received - alreadyReturned;
    const requested = scaled(item.quantityReturned, QTY_SCALE);
    if (requested > remaining) {
      throw new PurchaseReturnQuantityExceedsRemainingError(grnLine.uuid, item.quantityReturned, formatQty(remaining));
    }

    preparedLines.push({
      goodsReceiptLineId: grnLine.id,
      productUuid: grnLine.productUuid,
      warehouseUuid: grnLine.warehouseUuid,
      quantityReturned: item.quantityReturned,
      unitCost: grnLine.unitCost,
      lineNotes: item.lineNotes ?? null,
      createdBy: input.createdBy ?? null,
    });
  }

  return deps.repository.createPurchaseReturn(
    input.tenantId,
    {
      companyUuid: receipt.companyUuid,
      vendorId: order.vendorId,
      goodsReceiptId: receipt.id,
      purchaseInvoiceId,
      returnNumber: input.returnNumber,
      returnDate: toUtcMidnight(input.returnDate),
      reason: input.reason,
      notes: input.notes ?? null,
      createdBy: input.createdBy ?? null,
    },
    preparedLines,
  );
}

export async function getPurchaseReturn(
  input: { tenantId: bigint; userUuid: string; purchaseReturnUuid: string },
  deps: { repository: IPurchaseRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<PurchaseReturn> {
  await requirePurchaseReturnPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PURCHASE_RETURN_PERMISSIONS.view,
  );
  const purchaseReturn = await deps.repository.findPurchaseReturnByUuid(input.tenantId, input.purchaseReturnUuid);
  if (!purchaseReturn) {
    throw new PurchaseReturnNotFoundError(input.purchaseReturnUuid);
  }
  return purchaseReturn;
}

export async function listPurchaseReturnsByCompany(
  input: { tenantId: bigint; userUuid: string; companyUuid: string; goodsReceiptUuid?: string },
  deps: { repository: IPurchaseRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<PurchaseReturn[]> {
  await requirePurchaseReturnPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PURCHASE_RETURN_PERMISSIONS.view,
  );
  if (input.goodsReceiptUuid) {
    const receipt = await deps.repository.findGoodsReceiptByUuid(input.tenantId, input.goodsReceiptUuid);
    if (!receipt) {
      throw new GoodsReceiptNotFoundError(input.goodsReceiptUuid);
    }
    return deps.repository.listPurchaseReturnsByGoodsReceipt(input.tenantId, receipt.id);
  }
  return deps.repository.listPurchaseReturnsByCompany(input.tenantId, input.companyUuid);
}

/**
 * Ships an Initiated Purchase Return back to the Vendor (PRT-002, ADR-023):
 * - issues unreserved stock from each line's warehouse via Inventory `issueStock`;
 * - records `stockMovementUuid` on each returned line;
 * - transitions Purchase Return INITIATED -> SHIPPED with `shippedAt`.
 */
export async function shipPurchaseReturn(
  input: { tenantId: bigint; userUuid: string; purchaseReturnUuid: string; updatedBy?: bigint | null },
  deps: {
    repository: IPurchaseRepository;
    transactionRunner: ITransactionRunner;
    authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
    inventoryStockReservation: IInventoryStockReservationContract;
    clock: IClock;
  },
): Promise<PurchaseReturn> {
  await requirePurchaseReturnPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PURCHASE_RETURN_PERMISSIONS.ship,
  );

  const purchaseReturn = await deps.repository.findPurchaseReturnByUuid(input.tenantId, input.purchaseReturnUuid);
  if (!purchaseReturn) {
    throw new PurchaseReturnNotFoundError(input.purchaseReturnUuid);
  }
  if (purchaseReturn.status !== PurchaseReturnStatus.Initiated) {
    throw new InvalidPurchaseReturnStatusTransitionError(purchaseReturn.status, PurchaseReturnStatus.Shipped);
  }

  const movements = new Map<string, string>();
  for (const line of purchaseReturn.lines) {
    const issue = await deps.inventoryStockReservation.issueStock({
      tenantId: input.tenantId,
      companyUuid: purchaseReturn.companyUuid,
      warehouseUuid: line.warehouseUuid,
      productUuid: line.productUuid,
      quantity: line.quantityReturned,
      referenceType: "PURCHASE_RETURN",
      referenceUuid: purchaseReturn.uuid,
    });
    if (!issue.ok) {
      throw new PurchaseReturnStockIssueFailedError(line.productUuid, line.warehouseUuid, issue.reason);
    }
    movements.set(line.uuid, issue.stockMovementUuid);
  }

  return deps.transactionRunner.run(async (tx) => {
    for (const [lineUuid, stockMovementUuid] of movements.entries()) {
      await deps.repository.setPurchaseReturnLineStockMovement(input.tenantId, lineUuid, stockMovementUuid, tx);
    }
    return deps.repository.updatePurchaseReturn(
      input.tenantId,
      purchaseReturn.uuid,
      {
        status: PurchaseReturnStatus.Shipped,
        shippedAt: deps.clock.now(),
        updatedBy: input.updatedBy ?? null,
      },
      tx,
    );
  });
}

/**
 * Completes a Shipped Purchase Return (PRT-003, ADR-023):
 * - resolves the referenced (or specified) Posted/Partially Paid Purchase Invoice;
 * - automatically generates a linked Draft Debit Note (`reason: PURCHASE_RETURN`, `purchaseReturnUuid`);
 * - enforces remaining Invoice balance check (DBN-001);
 * - transitions Purchase Return SHIPPED -> COMPLETED with `debitNoteUuid` and `completedAt`.
 */
export async function completePurchaseReturn(
  input: {
    tenantId: bigint;
    userUuid: string;
    purchaseReturnUuid: string;
    debitNoteNumber: string;
    purchaseInvoiceUuid?: string | null;
    updatedBy?: bigint | null;
  },
  deps: {
    repository: IPurchaseRepository;
    transactionRunner: ITransactionRunner;
    authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
    clock: IClock;
  },
): Promise<PurchaseReturn> {
  await requirePurchaseReturnPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PURCHASE_RETURN_PERMISSIONS.complete,
  );

  const purchaseReturn = await deps.repository.findPurchaseReturnByUuid(input.tenantId, input.purchaseReturnUuid);
  if (!purchaseReturn) {
    throw new PurchaseReturnNotFoundError(input.purchaseReturnUuid);
  }
  if (purchaseReturn.status !== PurchaseReturnStatus.Shipped) {
    throw new InvalidPurchaseReturnStatusTransitionError(purchaseReturn.status, PurchaseReturnStatus.Completed);
  }

  const invoice = input.purchaseInvoiceUuid
    ? await deps.repository.findPurchaseInvoiceByUuid(input.tenantId, input.purchaseInvoiceUuid)
    : purchaseReturn.purchaseInvoiceId
      ? await deps.repository.findPurchaseInvoiceById(input.tenantId, purchaseReturn.purchaseInvoiceId)
      : null;

  if (!invoice || !ELIGIBLE_INVOICE_STATUSES.has(invoice.status)) {
    throw new PurchaseReturnInvoiceRequiredError(purchaseReturn.returnNumber);
  }

  const existingDn = await deps.repository.findDebitNoteByNumber(
    input.tenantId,
    purchaseReturn.companyUuid,
    input.debitNoteNumber,
  );
  if (existingDn) {
    throw new DebitNoteAlreadyExistsError(purchaseReturn.companyUuid, input.debitNoteNumber);
  }

  const receipt = await deps.repository.findGoodsReceiptById(input.tenantId, purchaseReturn.goodsReceiptId);
  const grnLineById = new Map((receipt?.lines ?? []).map((l) => [l.id, l]));
  const invLineByPoLineId = new Map(invoice.lines.map((l) => [l.purchaseOrderLineId, l]));

  let subtotalScaled = 0n;
  let taxScaled = 0n;

  const debitNoteLines = purchaseReturn.lines.map((line) => {
    const grnLine = grnLineById.get(line.goodsReceiptLineId);
    const invLine = grnLine ? invLineByPoLineId.get(grnLine.purchaseOrderLineId) : undefined;
    const unitPriceStr = line.unitCost;
    const taxRateStr = invLine?.taxRate ?? "0";

    const qtyScaled = scaled(line.quantityReturned, QTY_SCALE);
    const unitPriceScaled = scaled(unitPriceStr, MONEY_SCALE);
    const lineSubtotal = divRoundHalfUp(qtyScaled * unitPriceScaled, 10n ** BigInt(QTY_SCALE));
    const rateScaled = scaled(taxRateStr, RATE_SCALE);
    const lineTax = divRoundHalfUp(lineSubtotal * rateScaled, 100n * 10n ** BigInt(RATE_SCALE));
    const lineTotal = lineSubtotal + lineTax;

    subtotalScaled += lineSubtotal;
    taxScaled += lineTax;

    return {
      purchaseInvoiceLineId: invLine?.id ?? null,
      productUuid: line.productUuid,
      quantity: line.quantityReturned,
      unitPrice: unitPriceStr,
      lineSubtotal: formatMoney(lineSubtotal),
      taxRate: taxRateStr,
      taxAmount: formatMoney(lineTax),
      lineTotal: formatMoney(lineTotal),
      description: invLine?.description ?? line.lineNotes ?? null,
      createdBy: input.updatedBy ?? null,
    };
  });

  const totalScaled = subtotalScaled + taxScaled;
  const remainingBalance =
    scaled(invoice.totalAmount, MONEY_SCALE) -
    scaled(invoice.paidAmount, MONEY_SCALE) -
    scaled(invoice.debitedAmount, MONEY_SCALE);
  if (totalScaled > remainingBalance) {
    throw new DebitNoteExceedsInvoiceBalanceError(formatMoney(totalScaled), formatMoney(remainingBalance));
  }

  const now = deps.clock.now();
  return deps.transactionRunner.run(async (tx) => {
    const debitNote = await deps.repository.createDebitNote(
      input.tenantId,
      {
        companyUuid: purchaseReturn.companyUuid,
        vendorId: purchaseReturn.vendorId,
        purchaseInvoiceId: invoice.id,
        purchaseReturnUuid: purchaseReturn.uuid,
        debitNoteNumber: input.debitNoteNumber,
        currencyUuid: invoice.currencyUuid,
        postingDate: toUtcMidnight(now),
        reason: DebitNoteReason.PurchaseReturn,
        subtotalAmount: formatMoney(subtotalScaled),
        taxAmount: formatMoney(taxScaled),
        totalAmount: formatMoney(totalScaled),
        notes: `Generated from Purchase Return ${purchaseReturn.returnNumber}`,
        createdBy: input.updatedBy ?? null,
      },
      debitNoteLines,
      tx,
    );

    return deps.repository.updatePurchaseReturn(
      input.tenantId,
      purchaseReturn.uuid,
      {
        status: PurchaseReturnStatus.Completed,
        purchaseInvoiceId: invoice.id,
        debitNoteUuid: debitNote.uuid,
        completedAt: now,
        updatedBy: input.updatedBy ?? null,
      },
      tx,
    );
  });
}
