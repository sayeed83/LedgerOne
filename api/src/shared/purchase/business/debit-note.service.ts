import type { IAccountingJournalPostingContract } from "../../accounting/module.manifest";
import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { DebitNote } from "../domain/entities/debit-note.entity";
import { CreateDebitNoteLineProps } from "../domain/entities/debit-note-line.entity";
import { DebitNoteReason } from "../domain/enums/debit-note-reason.enum";
import { DebitNoteStatus } from "../domain/enums/debit-note-status.enum";
import { PurchaseInvoiceStatus } from "../domain/enums/purchase-invoice-status.enum";
import {
  DebitNoteAlreadyExistsError,
  DebitNoteExceedsInvoiceBalanceError,
  DebitNoteInvoiceNotEligibleError,
  DebitNoteNotFoundError,
  DebitNotePostingFailedError,
  DebitNoteQuantityExceedsInvoiceLineError,
  InvalidDebitNoteLineError,
  InvalidDebitNoteStatusTransitionError,
  PurchaseInvoiceNotFoundError,
} from "../domain/errors/purchase.errors";
import { IClock } from "../domain/interfaces/clock.interface";
import { IPurchaseRepository } from "../domain/interfaces/purchase-repository.interface";
import { ITransactionRunner } from "../domain/interfaces/transaction-runner.interface";
import { DEBIT_NOTE_PERMISSIONS, requireDebitNotePermission } from "./debit-note-authorization";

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

function toUtcMidnight(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

const ELIGIBLE_INVOICE_STATUSES = new Set<PurchaseInvoiceStatus>([
  PurchaseInvoiceStatus.Posted,
  PurchaseInvoiceStatus.PartiallyPaid,
]);

function remainingInvoiceBalanceScaled(invoice: { totalAmount: string; paidAmount: string; debitedAmount: string }): bigint {
  return (
    scaled(invoice.totalAmount, MONEY_SCALE) -
    scaled(invoice.paidAmount, MONEY_SCALE) -
    scaled(invoice.debitedAmount, MONEY_SCALE)
  );
}

export interface DebitNoteLineInput {
  purchaseInvoiceLineUuid?: string | null;
  productUuid?: string;
  quantity: string;
  unitPrice?: string;
  taxRate?: string;
  description?: string | null;
}

export interface CreateDebitNoteInput {
  tenantId: bigint;
  userUuid: string;
  purchaseInvoiceUuid: string;
  purchaseReturnUuid?: string | null;
  debitNoteNumber: string;
  postingDate: Date;
  reason: DebitNoteReason;
  notes?: string | null;
  lines: DebitNoteLineInput[];
  createdBy?: bigint | null;
}

/** Creates a Draft Debit Note against a Posted/Partially Paid Purchase Invoice (DBN-001, DBN-003, ADR-022). */
export async function createDebitNote(
  input: CreateDebitNoteInput,
  deps: { repository: IPurchaseRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<DebitNote> {
  await requireDebitNotePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    DEBIT_NOTE_PERMISSIONS.create,
  );

  if (input.lines.length === 0) {
    throw new InvalidDebitNoteLineError("A Debit Note must include at least one line item.");
  }

  const invoice = await deps.repository.findPurchaseInvoiceByUuid(input.tenantId, input.purchaseInvoiceUuid);
  if (!invoice) {
    throw new PurchaseInvoiceNotFoundError(input.purchaseInvoiceUuid);
  }
  if (!ELIGIBLE_INVOICE_STATUSES.has(invoice.status)) {
    throw new DebitNoteInvoiceNotEligibleError(invoice.uuid, invoice.status);
  }

  const remainingBalance = remainingInvoiceBalanceScaled(invoice);
  if (remainingBalance <= 0n) {
    throw new DebitNoteInvoiceNotEligibleError(invoice.uuid, "FULLY_SETTLED");
  }

  const existing = await deps.repository.findDebitNoteByNumber(input.tenantId, invoice.companyUuid, input.debitNoteNumber);
  if (existing) {
    throw new DebitNoteAlreadyExistsError(invoice.companyUuid, input.debitNoteNumber);
  }

  const invoiceLineByUuid = new Map(invoice.lines.map((line) => [line.uuid, line]));
  const seenInvoiceLines = new Set<string>();
  const preparedLines: CreateDebitNoteLineProps[] = [];

  let subtotalScaled = 0n;
  let taxScaled = 0n;

  for (const item of input.lines) {
    if (!UNSIGNED_DECIMAL.test(item.quantity) || scaled(item.quantity, QTY_SCALE) <= 0n) {
      throw new InvalidDebitNoteLineError(`Debit Note quantity '${item.quantity}' must be greater than zero.`);
    }

    let purchaseInvoiceLineId: bigint | null = null;
    let productUuid = item.productUuid;
    let unitPriceStr = item.unitPrice;
    let taxRateStr = item.taxRate;
    let description = item.description ?? null;

    if (item.purchaseInvoiceLineUuid) {
      if (seenInvoiceLines.has(item.purchaseInvoiceLineUuid)) {
        throw new InvalidDebitNoteLineError(`Duplicate Purchase Invoice line '${item.purchaseInvoiceLineUuid}' in Debit Note.`);
      }
      seenInvoiceLines.add(item.purchaseInvoiceLineUuid);

      const invoiceLine = invoiceLineByUuid.get(item.purchaseInvoiceLineUuid);
      if (!invoiceLine) {
        throw new InvalidDebitNoteLineError(
          `Purchase Invoice line '${item.purchaseInvoiceLineUuid}' does not belong to this Purchase Invoice.`,
        );
      }

      const requestedQty = scaled(item.quantity, QTY_SCALE);
      const invoicedQty = scaled(invoiceLine.quantity, QTY_SCALE);
      if (requestedQty > invoicedQty) {
        throw new DebitNoteQuantityExceedsInvoiceLineError(invoiceLine.uuid, item.quantity, invoiceLine.quantity);
      }

      purchaseInvoiceLineId = invoiceLine.id;
      productUuid = productUuid ?? invoiceLine.productUuid;
      unitPriceStr = unitPriceStr ?? invoiceLine.unitPrice;
      taxRateStr = taxRateStr ?? invoiceLine.taxRate;
      description = description ?? invoiceLine.description;
    }

    if (!productUuid) {
      throw new InvalidDebitNoteLineError(
        "Each Debit Note line must reference a Purchase Invoice line or specify a productUuid.",
      );
    }
    if (!unitPriceStr || !UNSIGNED_DECIMAL.test(unitPriceStr) || scaled(unitPriceStr, MONEY_SCALE) <= 0n) {
      throw new InvalidDebitNoteLineError(`Debit Note unit price '${unitPriceStr ?? ""}' must be greater than zero.`);
    }
    const resolvedTaxRate = taxRateStr ?? "0";
    if (!UNSIGNED_DECIMAL.test(resolvedTaxRate)) {
      throw new InvalidDebitNoteLineError(`Debit Note tax rate '${resolvedTaxRate}' must be non-negative.`);
    }

    const qtyScaled = scaled(item.quantity, QTY_SCALE);
    const unitPriceScaled = scaled(unitPriceStr, MONEY_SCALE);
    const lineSubtotal = divRoundHalfUp(qtyScaled * unitPriceScaled, 10n ** BigInt(QTY_SCALE));
    const rateScaled = scaled(resolvedTaxRate, RATE_SCALE);
    const lineTax = divRoundHalfUp(lineSubtotal * rateScaled, 100n * 10n ** BigInt(RATE_SCALE));
    const lineTotal = lineSubtotal + lineTax;

    subtotalScaled += lineSubtotal;
    taxScaled += lineTax;

    preparedLines.push({
      purchaseInvoiceLineId,
      productUuid,
      quantity: item.quantity,
      unitPrice: unitPriceStr,
      lineSubtotal: formatMoney(lineSubtotal),
      taxRate: resolvedTaxRate,
      taxAmount: formatMoney(lineTax),
      lineTotal: formatMoney(lineTotal),
      description,
      createdBy: input.createdBy ?? null,
    });
  }

  const totalScaled = subtotalScaled + taxScaled;
  if (totalScaled <= 0n) {
    throw new InvalidDebitNoteLineError("Debit Note total amount must be greater than zero.");
  }
  if (totalScaled > remainingBalance) {
    throw new DebitNoteExceedsInvoiceBalanceError(formatMoney(totalScaled), formatMoney(remainingBalance));
  }

  return deps.repository.createDebitNote(
    input.tenantId,
    {
      companyUuid: invoice.companyUuid,
      vendorId: invoice.vendorId,
      purchaseInvoiceId: invoice.id,
      purchaseReturnUuid: input.purchaseReturnUuid ?? null,
      debitNoteNumber: input.debitNoteNumber,
      currencyUuid: invoice.currencyUuid,
      postingDate: toUtcMidnight(input.postingDate),
      reason: input.reason,
      subtotalAmount: formatMoney(subtotalScaled),
      taxAmount: formatMoney(taxScaled),
      totalAmount: formatMoney(totalScaled),
      notes: input.notes ?? null,
      createdBy: input.createdBy ?? null,
    },
    preparedLines,
  );
}

export async function getDebitNote(
  input: { tenantId: bigint; userUuid: string; debitNoteUuid: string },
  deps: { repository: IPurchaseRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<DebitNote> {
  await requireDebitNotePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    DEBIT_NOTE_PERMISSIONS.view,
  );
  const debitNote = await deps.repository.findDebitNoteByUuid(input.tenantId, input.debitNoteUuid);
  if (!debitNote) {
    throw new DebitNoteNotFoundError(input.debitNoteUuid);
  }
  return debitNote;
}

export async function listDebitNotesByCompany(
  input: { tenantId: bigint; userUuid: string; companyUuid: string; purchaseInvoiceUuid?: string },
  deps: { repository: IPurchaseRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<DebitNote[]> {
  await requireDebitNotePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    DEBIT_NOTE_PERMISSIONS.view,
  );
  if (input.purchaseInvoiceUuid) {
    const invoice = await deps.repository.findPurchaseInvoiceByUuid(input.tenantId, input.purchaseInvoiceUuid);
    if (!invoice) {
      throw new PurchaseInvoiceNotFoundError(input.purchaseInvoiceUuid);
    }
    return deps.repository.listDebitNotesByPurchaseInvoice(input.tenantId, invoice.id);
  }
  return deps.repository.listDebitNotesByCompany(input.tenantId, input.companyUuid);
}

export interface PostDebitNoteInput {
  tenantId: bigint;
  userUuid: string;
  debitNoteUuid: string;
  payableAccountUuid: string;
  inventoryOrExpenseAccountUuid: string;
  taxInputAccountUuid?: string | null;
  updatedBy?: bigint | null;
}

/**
 * Posts a Draft Debit Note (DBN-001, DBN-002, ADR-022):
 * - re-verifies referenced Purchase Invoice is eligible and remaining balance covers Debit Note total;
 * - posts balanced reversing Journal Entry (Debit Accounts Payable, Credit Inventory/Expense, Credit Tax Input Credit if tax > 0);
 * - transitions Debit Note DRAFT -> POSTED (immutable) with `journalEntryUuid`.
 */
export async function postDebitNote(
  input: PostDebitNoteInput,
  deps: {
    repository: IPurchaseRepository;
    authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
    accountingJournalPosting: IAccountingJournalPostingContract;
  },
): Promise<DebitNote> {
  await requireDebitNotePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    DEBIT_NOTE_PERMISSIONS.post,
  );

  const debitNote = await deps.repository.findDebitNoteByUuid(input.tenantId, input.debitNoteUuid);
  if (!debitNote) {
    throw new DebitNoteNotFoundError(input.debitNoteUuid);
  }
  if (debitNote.status !== DebitNoteStatus.Draft) {
    throw new InvalidDebitNoteStatusTransitionError(debitNote.status, DebitNoteStatus.Posted);
  }

  const invoice = await deps.repository.findPurchaseInvoiceById(input.tenantId, debitNote.purchaseInvoiceId);
  if (!invoice) {
    throw new PurchaseInvoiceNotFoundError(debitNote.purchaseInvoiceId.toString());
  }
  if (!ELIGIBLE_INVOICE_STATUSES.has(invoice.status)) {
    throw new DebitNoteInvoiceNotEligibleError(invoice.uuid, invoice.status);
  }

  const remainingBalance = remainingInvoiceBalanceScaled(invoice);
  const totalScaled = scaled(debitNote.totalAmount, MONEY_SCALE);
  if (totalScaled > remainingBalance) {
    throw new DebitNoteExceedsInvoiceBalanceError(debitNote.totalAmount, formatMoney(remainingBalance));
  }

  const taxAmountScaled = scaled(debitNote.taxAmount, MONEY_SCALE);
  const journalLines = [
    { accountUuid: input.payableAccountUuid, debitAmount: debitNote.totalAmount, creditAmount: "0" },
    { accountUuid: input.inventoryOrExpenseAccountUuid, debitAmount: "0", creditAmount: debitNote.subtotalAmount },
  ];
  if (taxAmountScaled > 0n) {
    if (!input.taxInputAccountUuid) {
      throw new DebitNotePostingFailedError("A taxInputAccountUuid is required when taxAmount is greater than zero.");
    }
    journalLines.push({ accountUuid: input.taxInputAccountUuid, debitAmount: "0", creditAmount: debitNote.taxAmount });
  }

  const posting = await deps.accountingJournalPosting.createAndPostJournalEntry({
    tenantId: input.tenantId,
    companyUuid: debitNote.companyUuid,
    postingDate: debitNote.postingDate,
    narration: `Debit Note ${debitNote.debitNoteNumber} (${debitNote.reason}) for Purchase Invoice ${invoice.invoiceNumber}`,
    lines: journalLines,
    createdBy: input.updatedBy ?? null,
  });
  if (!posting.ok) {
    throw new DebitNotePostingFailedError(posting.reason);
  }

  return deps.repository.updateDebitNote(input.tenantId, debitNote.uuid, {
    status: DebitNoteStatus.Posted,
    journalEntryUuid: posting.journalEntryUuid,
    updatedBy: input.updatedBy ?? null,
  });
}

export interface ApplyDebitNoteInput {
  tenantId: bigint;
  userUuid: string;
  debitNoteUuid: string;
  updatedBy?: bigint | null;
}

/**
 * Applies a Posted Debit Note against its referenced Purchase Invoice (DBN-001, ADR-022):
 * - atomically increments `PurchaseInvoice.debitedAmount` (preserving `totalAmount`, PIV-004);
 * - transitions Purchase Invoice status to `PAID` when settled or `PARTIALLY_PAID` when partially settled;
 * - transitions Debit Note POSTED -> APPLIED with `appliedAt`.
 */
export async function applyDebitNote(
  input: ApplyDebitNoteInput,
  deps: {
    repository: IPurchaseRepository;
    transactionRunner: ITransactionRunner;
    authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
    clock: IClock;
  },
): Promise<DebitNote> {
  await requireDebitNotePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    DEBIT_NOTE_PERMISSIONS.apply,
  );

  const debitNote = await deps.repository.findDebitNoteByUuid(input.tenantId, input.debitNoteUuid);
  if (!debitNote) {
    throw new DebitNoteNotFoundError(input.debitNoteUuid);
  }
  if (debitNote.status !== DebitNoteStatus.Posted) {
    throw new InvalidDebitNoteStatusTransitionError(debitNote.status, DebitNoteStatus.Applied);
  }

  const invoice = await deps.repository.findPurchaseInvoiceById(input.tenantId, debitNote.purchaseInvoiceId);
  if (!invoice) {
    throw new PurchaseInvoiceNotFoundError(debitNote.purchaseInvoiceId.toString());
  }
  if (!ELIGIBLE_INVOICE_STATUSES.has(invoice.status)) {
    throw new DebitNoteInvoiceNotEligibleError(invoice.uuid, invoice.status);
  }

  const remainingBalance = remainingInvoiceBalanceScaled(invoice);
  const totalScaled = scaled(debitNote.totalAmount, MONEY_SCALE);
  if (totalScaled > remainingBalance) {
    throw new DebitNoteExceedsInvoiceBalanceError(debitNote.totalAmount, formatMoney(remainingBalance));
  }

  const nextDebitedScaled = scaled(invoice.debitedAmount, MONEY_SCALE) + totalScaled;
  const settledScaled = scaled(invoice.paidAmount, MONEY_SCALE) + nextDebitedScaled;
  const invoiceTotalScaled = scaled(invoice.totalAmount, MONEY_SCALE);
  const nextInvoiceStatus = settledScaled >= invoiceTotalScaled ? PurchaseInvoiceStatus.Paid : PurchaseInvoiceStatus.PartiallyPaid;

  return deps.transactionRunner.run(async (tx) => {
    await deps.repository.updatePurchaseInvoice(
      input.tenantId,
      invoice.uuid,
      {
        debitedAmount: formatMoney(nextDebitedScaled),
        status: nextInvoiceStatus,
        updatedBy: input.updatedBy ?? null,
      },
      tx,
    );
    return deps.repository.updateDebitNote(
      input.tenantId,
      debitNote.uuid,
      {
        status: DebitNoteStatus.Applied,
        appliedAt: deps.clock.now(),
        updatedBy: input.updatedBy ?? null,
      },
      tx,
    );
  });
}
