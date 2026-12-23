import type { IAccountingJournalPostingContract } from "../../accounting/module.manifest";
import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PurchaseInvoice } from "../domain/entities/purchase-invoice.entity";
import { CreatePurchaseInvoiceLineProps } from "../domain/entities/purchase-invoice-line.entity";
import { GoodsReceiptStatus } from "../domain/enums/goods-receipt-status.enum";
import { ItcEligibility } from "../domain/enums/itc-eligibility.enum";
import { PurchaseInvoiceStatus } from "../domain/enums/purchase-invoice-status.enum";
import { PurchaseOrderStatus } from "../domain/enums/purchase-order-status.enum";
import {
  GoodsReceiptNotFoundError,
  InvalidPurchaseInvoiceLineError,
  InvalidPurchaseInvoiceStatusTransitionError,
  PurchaseInvoiceAlreadyExistsError,
  PurchaseInvoiceNotFoundError,
  PurchaseInvoiceNotMatchedError,
  PurchaseInvoiceOrderNotEligibleError,
  PurchaseInvoicePostingFailedError,
  PurchaseOrderNotFoundError,
  VendorNotFoundError,
} from "../domain/errors/purchase.errors";
import { IPurchaseRepository } from "../domain/interfaces/purchase-repository.interface";
import { ITransactionRunner } from "../domain/interfaces/transaction-runner.interface";
import { PURCHASE_INVOICE_PERMISSIONS, requirePurchaseInvoicePermission } from "./purchase-invoice-authorization";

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

function formatRate(value: bigint): string {
  const str = value.toString().padStart(RATE_SCALE + 1, "0");
  return `${str.slice(0, -RATE_SCALE)}.${str.slice(-RATE_SCALE)}`;
}

function formatQty(value: bigint): string {
  const str = value.toString().padStart(QTY_SCALE + 1, "0");
  const whole = str.slice(0, -QTY_SCALE);
  const fraction = str.slice(-QTY_SCALE).replace(/0+$/, "");
  return fraction ? `${whole}.${fraction}` : whole;
}

function parsePaymentTermsDays(terms: string | null): number {
  if (!terms) return 0;
  const match = terms.match(/\d+/);
  return match ? Number(match[0]) : 0;
}

function addDays(date: Date, days: number): Date {
  const copy = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  copy.setUTCDate(copy.getUTCDate() + days);
  return copy;
}

const ELIGIBLE_ORDER_STATUSES = new Set<PurchaseOrderStatus>([
  PurchaseOrderStatus.Confirmed,
  PurchaseOrderStatus.PartiallyReceived,
  PurchaseOrderStatus.Received,
]);

export interface PurchaseInvoiceLineInput {
  purchaseOrderLineUuid: string;
  quantity: string;
  unitPrice: string;
  taxRate?: string;
  description?: string | null;
}

export async function createPurchaseInvoice(
  input: {
    tenantId: bigint;
    userUuid: string;
    purchaseOrderUuid: string;
    goodsReceiptUuid?: string | null;
    invoiceNumber: string;
    postingDate: Date;
    dueDate?: Date | null;
    isReverseCharge?: boolean;
    itcEligibility?: ItcEligibility;
    itcEligiblePercent?: string;
    taxInvoiceDocumentRef?: string | null;
    isTaxDocumentCompliant?: boolean;
    notes?: string | null;
    lines: PurchaseInvoiceLineInput[];
    createdBy?: bigint | null;
  },
  deps: { repository: IPurchaseRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<PurchaseInvoice> {
  await requirePurchaseInvoicePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PURCHASE_INVOICE_PERMISSIONS.create,
  );

  if (input.lines.length === 0) {
    throw new InvalidPurchaseInvoiceLineError("A Purchase Invoice must include at least one line item.");
  }

  const order = await deps.repository.findPurchaseOrderByUuid(input.tenantId, input.purchaseOrderUuid);
  if (!order) {
    throw new PurchaseOrderNotFoundError(input.purchaseOrderUuid);
  }
  if (!ELIGIBLE_ORDER_STATUSES.has(order.status)) {
    throw new PurchaseInvoiceOrderNotEligibleError(order.uuid, order.status);
  }

  let goodsReceiptId: bigint | null = null;
  if (input.goodsReceiptUuid) {
    const grn = await deps.repository.findGoodsReceiptByUuid(input.tenantId, input.goodsReceiptUuid);
    if (!grn) {
      throw new GoodsReceiptNotFoundError(input.goodsReceiptUuid);
    }
    if (grn.purchaseOrderId !== order.id) {
      throw new InvalidPurchaseInvoiceLineError("Selected Goods Receipt does not belong to this Purchase Order.");
    }
    goodsReceiptId = grn.id;
  }

  const existing = await deps.repository.findPurchaseInvoiceByNumber(input.tenantId, order.companyUuid, input.invoiceNumber);
  if (existing) {
    throw new PurchaseInvoiceAlreadyExistsError(order.companyUuid, input.invoiceNumber);
  }

  const vendor = await deps.repository.findVendorById(input.tenantId, order.vendorId);
  if (!vendor) {
    throw new VendorNotFoundError(order.vendorId.toString());
  }

  const orderLineByUuid = new Map(order.lines.map((l) => [l.uuid, l]));
  const seen = new Set<string>();
  const preparedLines: CreatePurchaseInvoiceLineProps[] = [];
  let subtotalScaled = 0n;
  let taxScaled = 0n;

  for (const item of input.lines) {
    if (seen.has(item.purchaseOrderLineUuid)) {
      throw new InvalidPurchaseInvoiceLineError(`Duplicate Purchase Order line '${item.purchaseOrderLineUuid}'.`);
    }
    seen.add(item.purchaseOrderLineUuid);

    if (!UNSIGNED_DECIMAL.test(item.quantity) || scaled(item.quantity, QTY_SCALE) <= 0n) {
      throw new InvalidPurchaseInvoiceLineError(`Invoice quantity '${item.quantity}' must be greater than zero.`);
    }
    if (!UNSIGNED_DECIMAL.test(item.unitPrice)) {
      throw new InvalidPurchaseInvoiceLineError(`Invoice unitPrice '${item.unitPrice}' must be non-negative.`);
    }
    const taxRateStr = item.taxRate ?? "0";
    if (!UNSIGNED_DECIMAL.test(taxRateStr)) {
      throw new InvalidPurchaseInvoiceLineError(`Invoice taxRate '${taxRateStr}' must be non-negative.`);
    }

    const orderLine = orderLineByUuid.get(item.purchaseOrderLineUuid);
    if (!orderLine) {
      throw new InvalidPurchaseInvoiceLineError(`Purchase Order line '${item.purchaseOrderLineUuid}' does not belong to this order.`);
    }

    const qtyScaled = scaled(item.quantity, QTY_SCALE);
    const unitPriceScaled = scaled(item.unitPrice, MONEY_SCALE);
    const lineSubtotal = divRoundHalfUp(qtyScaled * unitPriceScaled, 10n ** BigInt(QTY_SCALE));
    const rateScaled = scaled(taxRateStr, RATE_SCALE);
    const lineTax = divRoundHalfUp(lineSubtotal * rateScaled, 100n * 10n ** BigInt(RATE_SCALE));
    const lineTotal = lineSubtotal + lineTax;

    subtotalScaled += lineSubtotal;
    taxScaled += lineTax;

    preparedLines.push({
      purchaseOrderLineId: orderLine.id,
      productUuid: orderLine.productUuid,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      lineSubtotal: formatMoney(lineSubtotal),
      taxRate: taxRateStr,
      taxAmount: formatMoney(lineTax),
      lineTotal: formatMoney(lineTotal),
      description: item.description ?? orderLine.description,
      createdBy: input.createdBy ?? null,
    });
  }

  const isReverseCharge = input.isReverseCharge ?? false;
  // Under Reverse Charge (Ch.69, RVC-001), the Vendor does not charge local tax,
  // so AP payable (`totalAmount`) equals `subtotalAmount` while `taxAmount` holds the self-assessed tax.
  const totalScaled = isReverseCharge ? subtotalScaled : subtotalScaled + taxScaled;

  // Input Tax Credit determination & proportional apportionment (Ch.70, ITC-001–ITC-003, ADR-031).
  const itcEligibility = input.itcEligibility ?? ItcEligibility.Eligible;
  let itcPercentScaled = 100n * 10n ** BigInt(RATE_SCALE);
  let creditableTaxScaled = taxScaled;
  if (itcEligibility === ItcEligibility.Ineligible) {
    itcPercentScaled = 0n;
    creditableTaxScaled = 0n;
  } else if (itcEligibility === ItcEligibility.Partial) {
    if (!input.itcEligiblePercent || !UNSIGNED_DECIMAL.test(input.itcEligiblePercent)) {
      throw new InvalidPurchaseInvoiceLineError("itcEligiblePercent is required for PARTIAL Input Tax Credit eligibility (ITC-003).");
    }
    const parsedPct = scaled(input.itcEligiblePercent, RATE_SCALE);
    const hundredPct = 100n * 10n ** BigInt(RATE_SCALE);
    if (parsedPct <= 0n || parsedPct >= hundredPct) {
      throw new InvalidPurchaseInvoiceLineError(
        "itcEligiblePercent must be strictly between 0 and 100 for PARTIAL Input Tax Credit eligibility (ITC-003).",
      );
    }
    itcPercentScaled = parsedPct;
    creditableTaxScaled = divRoundHalfUp(taxScaled * itcPercentScaled, hundredPct);
  }
  const isTaxDocumentCompliant = input.isTaxDocumentCompliant ?? true;
  const dueDate = input.dueDate ?? addDays(input.postingDate, parsePaymentTermsDays(vendor.paymentTerms));

  return deps.repository.createPurchaseInvoice(
    input.tenantId,
    {
      companyUuid: order.companyUuid,
      vendorId: order.vendorId,
      purchaseOrderId: order.id,
      goodsReceiptId,
      invoiceNumber: input.invoiceNumber,
      currencyUuid: order.currencyUuid,
      postingDate: input.postingDate,
      dueDate,
      subtotalAmount: formatMoney(subtotalScaled),
      taxAmount: formatMoney(taxScaled),
      totalAmount: formatMoney(totalScaled),
      isReverseCharge,
      itcEligibility,
      itcEligiblePercent: formatRate(itcPercentScaled),
      creditableTaxAmount: formatMoney(creditableTaxScaled),
      taxInvoiceDocumentRef: input.taxInvoiceDocumentRef ?? null,
      isTaxDocumentCompliant,
      notes: input.notes ?? null,
      createdBy: input.createdBy ?? null,
    },
    preparedLines,
  );
}

export async function getPurchaseInvoice(
  input: { tenantId: bigint; userUuid: string; purchaseInvoiceUuid: string },
  deps: { repository: IPurchaseRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<PurchaseInvoice> {
  await requirePurchaseInvoicePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PURCHASE_INVOICE_PERMISSIONS.view,
  );
  const invoice = await deps.repository.findPurchaseInvoiceByUuid(input.tenantId, input.purchaseInvoiceUuid);
  if (!invoice) {
    throw new PurchaseInvoiceNotFoundError(input.purchaseInvoiceUuid);
  }
  return invoice;
}

export async function listPurchaseInvoicesByCompany(
  input: { tenantId: bigint; userUuid: string; companyUuid: string; purchaseOrderUuid?: string },
  deps: { repository: IPurchaseRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<PurchaseInvoice[]> {
  await requirePurchaseInvoicePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PURCHASE_INVOICE_PERMISSIONS.view,
  );
  if (input.purchaseOrderUuid) {
    const order = await deps.repository.findPurchaseOrderByUuid(input.tenantId, input.purchaseOrderUuid);
    if (!order) {
      throw new PurchaseOrderNotFoundError(input.purchaseOrderUuid);
    }
    return deps.repository.listPurchaseInvoicesByPurchaseOrder(input.tenantId, order.id);
  }
  return deps.repository.listPurchaseInvoicesByCompany(input.tenantId, input.companyUuid);
}

/**
 * Three-way match (PO-004, PIV-001, ADR-021 §3): reconciles every Invoice line
 * against its Purchase Order line and linked Accepted Goods Receipt line.
 * Transitions to `MATCHED` on full reconciliation or `DISCREPANCY` with notes.
 */
export async function matchPurchaseInvoice(
  input: { tenantId: bigint; userUuid: string; purchaseInvoiceUuid: string; updatedBy?: bigint | null },
  deps: { repository: IPurchaseRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<PurchaseInvoice> {
  await requirePurchaseInvoicePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PURCHASE_INVOICE_PERMISSIONS.match,
  );

  const invoice = await deps.repository.findPurchaseInvoiceByUuid(input.tenantId, input.purchaseInvoiceUuid);
  if (!invoice) {
    throw new PurchaseInvoiceNotFoundError(input.purchaseInvoiceUuid);
  }
  if (invoice.status !== PurchaseInvoiceStatus.Draft && invoice.status !== PurchaseInvoiceStatus.Discrepancy) {
    throw new InvalidPurchaseInvoiceStatusTransitionError(invoice.status, PurchaseInvoiceStatus.Matched);
  }

  const order = await deps.repository.findPurchaseOrderById(input.tenantId, invoice.purchaseOrderId);
  if (!order) {
    throw new PurchaseOrderNotFoundError(invoice.purchaseOrderId.toString());
  }

  const discrepancies: string[] = [];
  if (!invoice.goodsReceiptId) {
    discrepancies.push("Missing linked Goods Receipt required for three-way match (PO-004).");
  } else {
    const grn = await deps.repository.findGoodsReceiptById(input.tenantId, invoice.goodsReceiptId);
    if (!grn) {
      discrepancies.push("Linked Goods Receipt was not found.");
    } else if (grn.status !== GoodsReceiptStatus.Accepted) {
      discrepancies.push(`Linked Goods Receipt '${grn.receiptNumber}' is in status '${grn.status}' (must be ACCEPTED).`);
    } else {
      const poLineById = new Map(order.lines.map((l) => [l.id, l]));
      const grnLineByPoLineId = new Map(grn.lines.map((l) => [l.purchaseOrderLineId, l]));

      for (const line of invoice.lines) {
        const poLine = poLineById.get(line.purchaseOrderLineId);
        const grnLine = grnLineByPoLineId.get(line.purchaseOrderLineId);
        if (!poLine) {
          discrepancies.push(`Line '${line.uuid}': missing corresponding Purchase Order line.`);
          continue;
        }
        const qty = scaled(line.quantity, QTY_SCALE);
        const poRemaining = scaled(poLine.quantityOrdered, QTY_SCALE) - scaled(poLine.quantityInvoiced, QTY_SCALE);
        if (qty > poRemaining) {
          discrepancies.push(
            `Line '${line.uuid}': billed qty (${line.quantity}) exceeds PO remaining uninvoiced qty (${formatQty(poRemaining)}).`,
          );
        }
        if (scaled(line.unitPrice, MONEY_SCALE) !== scaled(poLine.unitPrice, MONEY_SCALE)) {
          discrepancies.push(
            `Line '${line.uuid}': billed price (${line.unitPrice}) differs from PO price (${poLine.unitPrice}).`,
          );
        }
        if (!grnLine) {
          discrepancies.push(`Line '${line.uuid}': no matching accepted line on Goods Receipt '${grn.receiptNumber}'.`);
        } else {
          const acceptedQty = scaled(grnLine.quantityAccepted, QTY_SCALE);
          if (qty > acceptedQty) {
            discrepancies.push(
              `Line '${line.uuid}': billed qty (${line.quantity}) exceeds GRN accepted qty (${grnLine.quantityAccepted}).`,
            );
          }
          if (scaled(line.unitPrice, MONEY_SCALE) !== scaled(grnLine.unitCost, MONEY_SCALE)) {
            discrepancies.push(
              `Line '${line.uuid}': billed price (${line.unitPrice}) differs from GRN unit cost (${grnLine.unitCost}).`,
            );
          }
        }
      }
    }
  }

  const nextStatus = discrepancies.length === 0 ? PurchaseInvoiceStatus.Matched : PurchaseInvoiceStatus.Discrepancy;
  return deps.repository.updatePurchaseInvoice(input.tenantId, invoice.uuid, {
    status: nextStatus,
    discrepancyNotes: discrepancies.length === 0 ? null : discrepancies.join(" | "),
    updatedBy: input.updatedBy ?? null,
  });
}

/**
 * Posts a MATCHED Purchase Invoice (PIV-001, PIV-002, PIV-004, PO-003):
 * - Debit Inventory/Expense (`subtotalAmount`)
 * - Debit Tax Input Credit (`taxAmount`, if > 0)
 * - Credit Accounts Payable (`totalAmount`)
 * - Updates `PurchaseOrderLine.quantityInvoiced` and PO status.
 */
export async function postPurchaseInvoice(
  input: {
    tenantId: bigint;
    userUuid: string;
    purchaseInvoiceUuid: string;
    inventoryOrExpenseAccountUuid: string;
    payableAccountUuid: string;
    taxInputAccountUuid?: string | null;
    taxPayableAccountUuid?: string | null;
    updatedBy?: bigint | null;
  },
  deps: {
    repository: IPurchaseRepository;
    transactionRunner: ITransactionRunner;
    authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
    accountingJournalPosting: IAccountingJournalPostingContract;
  },
): Promise<PurchaseInvoice> {
  await requirePurchaseInvoicePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PURCHASE_INVOICE_PERMISSIONS.post,
  );

  const invoice = await deps.repository.findPurchaseInvoiceByUuid(input.tenantId, input.purchaseInvoiceUuid);
  if (!invoice) {
    throw new PurchaseInvoiceNotFoundError(input.purchaseInvoiceUuid);
  }
  if (invoice.status !== PurchaseInvoiceStatus.Matched) {
    throw new PurchaseInvoiceNotMatchedError(invoice.uuid, invoice.status);
  }

  const order = await deps.repository.findPurchaseOrderById(input.tenantId, invoice.purchaseOrderId);
  if (!order) {
    throw new PurchaseOrderNotFoundError(invoice.purchaseOrderId.toString());
  }

  const subtotalScaled = scaled(invoice.subtotalAmount, MONEY_SCALE);
  const taxScaled = scaled(invoice.taxAmount, MONEY_SCALE);
  const rawCreditableScaled =
    invoice.itcEligibility === ItcEligibility.Ineligible
      ? 0n
      : scaled(invoice.creditableTaxAmount, MONEY_SCALE);
  const creditableScaled = rawCreditableScaled > taxScaled ? taxScaled : rawCreditableScaled;
  const ineligibleScaled = taxScaled - creditableScaled;

  // ITC-002: valid compliant tax invoice is required before claiming any Input Tax Credit.
  if (creditableScaled > 0n && !invoice.isTaxDocumentCompliant) {
    throw new PurchaseInvoicePostingFailedError(
      "A compliant tax invoice document is required before claiming Input Tax Credit (ITC-002).",
    );
  }

  // ITC-004: non-creditable/ineligible input tax is absorbed into Inventory/Expense cost.
  const inventoryOrExpenseDebit = formatMoney(subtotalScaled + ineligibleScaled);
  const journalLines = [
    { accountUuid: input.inventoryOrExpenseAccountUuid, debitAmount: inventoryOrExpenseDebit, creditAmount: "0" },
    { accountUuid: input.payableAccountUuid, debitAmount: "0", creditAmount: invoice.isReverseCharge ? invoice.subtotalAmount : invoice.totalAmount },
  ];
  if (creditableScaled > 0n) {
    if (!input.taxInputAccountUuid) {
      throw new PurchaseInvoicePostingFailedError("A taxInputAccountUuid is required when creditableTaxAmount is greater than zero.");
    }
    journalLines.push({ accountUuid: input.taxInputAccountUuid, debitAmount: formatMoney(creditableScaled), creditAmount: "0" });
  }
  if (invoice.isReverseCharge && taxScaled > 0n) {
    if (!input.taxPayableAccountUuid) {
      throw new PurchaseInvoicePostingFailedError(
        "A taxPayableAccountUuid is required when posting a Reverse Charge Purchase Invoice with taxAmount > 0 (RVC-001).",
      );
    }
    journalLines.push({ accountUuid: input.taxPayableAccountUuid, debitAmount: "0", creditAmount: invoice.taxAmount });
  }

  const posting = await deps.accountingJournalPosting.createAndPostJournalEntry({
    tenantId: input.tenantId,
    companyUuid: invoice.companyUuid,
    postingDate: invoice.postingDate,
    narration: `Purchase Invoice ${invoice.invoiceNumber}`,
    lines: journalLines,
    createdBy: input.updatedBy ?? null,
  });
  if (!posting.ok) {
    throw new PurchaseInvoicePostingFailedError(posting.reason);
  }

  const orderLineById = new Map(order.lines.map((l) => [l.id, l]));
  const updatedInvoiced = new Map<bigint, bigint>();
  for (const line of invoice.lines) {
    const poLine = orderLineById.get(line.purchaseOrderLineId);
    if (!poLine) continue;
    updatedInvoiced.set(poLine.id, scaled(poLine.quantityInvoiced, QTY_SCALE) + scaled(line.quantity, QTY_SCALE));
  }

  const allReceived = order.lines.every(
    (l) => scaled(l.quantityReceived, QTY_SCALE) >= scaled(l.quantityOrdered, QTY_SCALE),
  );
  const allInvoiced = order.lines.every(
    (l) => (updatedInvoiced.get(l.id) ?? scaled(l.quantityInvoiced, QTY_SCALE)) >= scaled(l.quantityOrdered, QTY_SCALE),
  );
  const nextOrderStatus = allReceived && allInvoiced ? PurchaseOrderStatus.Closed : allInvoiced ? PurchaseOrderStatus.Invoiced : order.status;

  return deps.transactionRunner.run(async (tx) => {
    for (const [poLineId, qty] of updatedInvoiced.entries()) {
      await deps.repository.updatePurchaseOrderLineInvoiced(input.tenantId, poLineId, formatQty(qty), tx);
    }
    if (nextOrderStatus !== order.status) {
      await deps.repository.updatePurchaseOrder(
        input.tenantId,
        order.uuid,
        { status: nextOrderStatus, updatedBy: input.updatedBy ?? null },
        undefined,
        tx,
      );
    }
    return deps.repository.updatePurchaseInvoice(
      input.tenantId,
      invoice.uuid,
      { status: PurchaseInvoiceStatus.Posted, journalEntryUuid: posting.journalEntryUuid, updatedBy: input.updatedBy ?? null },
      tx,
    );
  });
}
