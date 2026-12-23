import type { IAccountingJournalPostingContract } from "../../accounting/module.manifest";
import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { CreditNote } from "../domain/entities/credit-note.entity";
import { CreateCreditNoteLineProps } from "../domain/entities/credit-note-line.entity";
import { CreditNoteReason } from "../domain/enums/credit-note-reason.enum";
import { CreditNoteStatus } from "../domain/enums/credit-note-status.enum";
import { InvoiceStatus } from "../domain/enums/invoice-status.enum";
import {
  CreditNoteAlreadyExistsError,
  CreditNoteExceedsInvoiceBalanceError,
  CreditNoteInvoiceNotEligibleError,
  CreditNoteNotFoundError,
  CreditNotePostingFailedError,
  CreditNoteQuantityExceedsInvoiceLineError,
  InvalidCreditNoteLineError,
  InvalidCreditNoteStatusTransitionError,
  InvoiceNotFoundError,
} from "../domain/errors/sales.errors";
import { IClock } from "../domain/interfaces/clock.interface";
import { ISalesRepository } from "../domain/interfaces/sales-repository.interface";
import { ITransactionRunner } from "../domain/interfaces/transaction-runner.interface";
import { fromCalendarDate, isNonNegativeDecimalString, toCalendarDate } from "./price-list-line-rules";
import { CREDIT_NOTE_PERMISSIONS, requireCreditNotePermission } from "./credit-note-authorization";

const QTY_SCALE = 6;
const MONEY_SCALE = 4;
const RATE_SCALE = 4;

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

const ELIGIBLE_INVOICE_STATUSES = new Set<InvoiceStatus>([InvoiceStatus.Posted, InvoiceStatus.PartiallyPaid]);

function remainingInvoiceBalanceScaled(invoice: { totalAmount: string; paidAmount: string; creditedAmount: string }): bigint {
  return (
    scaled(invoice.totalAmount, MONEY_SCALE) -
    scaled(invoice.paidAmount, MONEY_SCALE) -
    scaled(invoice.creditedAmount, MONEY_SCALE)
  );
}

export interface CreditNoteLineInput {
  invoiceLineUuid?: string | null;
  productUuid?: string;
  quantity: string;
  unitPrice?: string;
  taxRate?: string;
  description?: string | null;
}

export interface CreateCreditNoteInput {
  tenantId: bigint;
  userUuid: string;
  invoiceUuid: string;
  salesReturnUuid?: string | null;
  creditNoteNumber: string;
  postingDate: Date;
  reason: CreditNoteReason;
  notes?: string | null;
  lines: CreditNoteLineInput[];
  createdBy?: bigint | null;
}

export async function createCreditNote(
  input: CreateCreditNoteInput,
  deps: { repository: ISalesRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<CreditNote> {
  await requireCreditNotePermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, CREDIT_NOTE_PERMISSIONS.create);

  if (input.lines.length === 0) {
    throw new InvalidCreditNoteLineError("A Credit Note must include at least one line item.");
  }

  const invoice = await deps.repository.findInvoiceByUuid(input.tenantId, input.invoiceUuid);
  if (!invoice) {
    throw new InvoiceNotFoundError(input.invoiceUuid);
  }
  if (!ELIGIBLE_INVOICE_STATUSES.has(invoice.status)) {
    throw new CreditNoteInvoiceNotEligibleError(invoice.uuid, invoice.status);
  }

  const remainingBalance = remainingInvoiceBalanceScaled(invoice);
  if (remainingBalance <= 0n) {
    throw new CreditNoteInvoiceNotEligibleError(invoice.uuid, "FULLY_SETTLED");
  }

  const existing = await deps.repository.findCreditNoteByNumber(input.tenantId, invoice.companyUuid, input.creditNoteNumber);
  if (existing) {
    throw new CreditNoteAlreadyExistsError(invoice.companyUuid, input.creditNoteNumber);
  }

  const invoiceLineByUuid = new Map(invoice.lines.map((line) => [line.uuid, line]));
  const seenInvoiceLines = new Set<string>();
  const preparedLines: CreateCreditNoteLineProps[] = [];

  let subtotalScaled = 0n;
  let taxScaled = 0n;

  for (const item of input.lines) {
    if (!isNonNegativeDecimalString(item.quantity) || scaled(item.quantity, QTY_SCALE) <= 0n) {
      throw new InvalidCreditNoteLineError(`Credit Note quantity '${item.quantity}' must be greater than zero.`);
    }

    let invoiceLineId: bigint | null = null;
    let productUuid = item.productUuid;
    let unitPriceStr = item.unitPrice;
    let taxRateStr = item.taxRate;
    let description = item.description ?? null;

    if (item.invoiceLineUuid) {
      if (seenInvoiceLines.has(item.invoiceLineUuid)) {
        throw new InvalidCreditNoteLineError(`Duplicate Invoice line '${item.invoiceLineUuid}' in Credit Note.`);
      }
      seenInvoiceLines.add(item.invoiceLineUuid);

      const invoiceLine = invoiceLineByUuid.get(item.invoiceLineUuid);
      if (!invoiceLine) {
        throw new InvalidCreditNoteLineError(`Invoice line '${item.invoiceLineUuid}' does not belong to this Invoice.`);
      }

      const requestedQty = scaled(item.quantity, QTY_SCALE);
      const invoicedQty = scaled(invoiceLine.quantity, QTY_SCALE);
      if (requestedQty > invoicedQty) {
        throw new CreditNoteQuantityExceedsInvoiceLineError(invoiceLine.uuid, item.quantity, invoiceLine.quantity);
      }

      invoiceLineId = invoiceLine.id;
      productUuid = productUuid ?? invoiceLine.productUuid;
      unitPriceStr = unitPriceStr ?? invoiceLine.unitPrice;
      taxRateStr = taxRateStr ?? invoiceLine.taxRate;
      description = description ?? invoiceLine.description;
    }

    if (!productUuid) {
      throw new InvalidCreditNoteLineError("Each Credit Note line must reference an Invoice line or specify a productUuid.");
    }
    if (!unitPriceStr || !isNonNegativeDecimalString(unitPriceStr) || scaled(unitPriceStr, MONEY_SCALE) <= 0n) {
      throw new InvalidCreditNoteLineError(`Credit Note unit price '${unitPriceStr ?? ""}' must be greater than zero.`);
    }
    const resolvedTaxRate = taxRateStr ?? "0";
    if (!isNonNegativeDecimalString(resolvedTaxRate)) {
      throw new InvalidCreditNoteLineError(`Credit Note tax rate '${resolvedTaxRate}' must be non-negative.`);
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
      invoiceLineId,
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
    throw new InvalidCreditNoteLineError("Credit Note total amount must be greater than zero.");
  }
  if (totalScaled > remainingBalance) {
    throw new CreditNoteExceedsInvoiceBalanceError(formatMoney(totalScaled), formatMoney(remainingBalance));
  }

  return deps.repository.createCreditNote(
    input.tenantId,
    {
      companyUuid: invoice.companyUuid,
      customerId: invoice.customerId,
      invoiceId: invoice.id,
      salesReturnUuid: input.salesReturnUuid ?? null,
      creditNoteNumber: input.creditNoteNumber,
      currencyUuid: invoice.currencyUuid,
      postingDate: fromCalendarDate(toCalendarDate(input.postingDate)),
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

export async function getCreditNote(
  input: { tenantId: bigint; userUuid: string; creditNoteUuid: string },
  deps: { repository: ISalesRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<CreditNote> {
  await requireCreditNotePermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, CREDIT_NOTE_PERMISSIONS.view);
  const creditNote = await deps.repository.findCreditNoteByUuid(input.tenantId, input.creditNoteUuid);
  if (!creditNote) {
    throw new CreditNoteNotFoundError(input.creditNoteUuid);
  }
  return creditNote;
}

export async function listCreditNotesByCompany(
  input: { tenantId: bigint; userUuid: string; companyUuid: string; invoiceUuid?: string },
  deps: { repository: ISalesRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<CreditNote[]> {
  await requireCreditNotePermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, CREDIT_NOTE_PERMISSIONS.view);
  if (input.invoiceUuid) {
    const invoice = await deps.repository.findInvoiceByUuid(input.tenantId, input.invoiceUuid);
    if (!invoice) {
      throw new InvoiceNotFoundError(input.invoiceUuid);
    }
    return deps.repository.listCreditNotesByInvoice(input.tenantId, invoice.id);
  }
  return deps.repository.listCreditNotesByCompany(input.tenantId, input.companyUuid);
}

export interface PostCreditNoteInput {
  tenantId: bigint;
  userUuid: string;
  creditNoteUuid: string;
  receivableAccountUuid: string;
  revenueAccountUuid: string;
  taxPayableAccountUuid?: string | null;
  updatedBy?: bigint | null;
}

/**
 * Posts a Draft Credit Note (CRN-001, CRN-002, ADR-014 §2):
 * - re-verifies referenced Invoice is eligible and remaining balance covers Credit Note total;
 * - posts balanced reversing Journal Entry (Debit Revenue/Returns, Debit Tax Payable if tax > 0, Credit AR);
 * - transitions Credit Note DRAFT -> POSTED (immutable) with `journalEntryUuid`.
 */
export async function postCreditNote(
  input: PostCreditNoteInput,
  deps: {
    repository: ISalesRepository;
    authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
    accountingJournalPosting: IAccountingJournalPostingContract;
  },
): Promise<CreditNote> {
  await requireCreditNotePermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, CREDIT_NOTE_PERMISSIONS.post);

  const creditNote = await deps.repository.findCreditNoteByUuid(input.tenantId, input.creditNoteUuid);
  if (!creditNote) {
    throw new CreditNoteNotFoundError(input.creditNoteUuid);
  }
  if (creditNote.status !== CreditNoteStatus.Draft) {
    throw new InvalidCreditNoteStatusTransitionError(creditNote.status, CreditNoteStatus.Posted);
  }

  const invoice = await deps.repository.findInvoiceById(input.tenantId, creditNote.invoiceId);
  if (!invoice) {
    throw new InvoiceNotFoundError(creditNote.invoiceId.toString());
  }
  if (!ELIGIBLE_INVOICE_STATUSES.has(invoice.status)) {
    throw new CreditNoteInvoiceNotEligibleError(invoice.uuid, invoice.status);
  }

  const remainingBalance = remainingInvoiceBalanceScaled(invoice);
  const totalScaled = scaled(creditNote.totalAmount, MONEY_SCALE);
  if (totalScaled > remainingBalance) {
    throw new CreditNoteExceedsInvoiceBalanceError(creditNote.totalAmount, formatMoney(remainingBalance));
  }

  const taxAmountScaled = scaled(creditNote.taxAmount, MONEY_SCALE);
  const journalLines = [
    { accountUuid: input.revenueAccountUuid, debitAmount: creditNote.subtotalAmount, creditAmount: "0" },
    { accountUuid: input.receivableAccountUuid, debitAmount: "0", creditAmount: creditNote.totalAmount },
  ];
  if (taxAmountScaled > 0n) {
    if (!input.taxPayableAccountUuid) {
      throw new CreditNotePostingFailedError("A taxPayableAccountUuid is required when taxAmount is greater than zero.");
    }
    journalLines.push({ accountUuid: input.taxPayableAccountUuid, debitAmount: creditNote.taxAmount, creditAmount: "0" });
  }

  const posting = await deps.accountingJournalPosting.createAndPostJournalEntry({
    tenantId: input.tenantId,
    companyUuid: creditNote.companyUuid,
    postingDate: creditNote.postingDate,
    narration: `Credit Note ${creditNote.creditNoteNumber} (${creditNote.reason}) for Invoice ${invoice.invoiceNumber}`,
    lines: journalLines,
    createdBy: input.updatedBy ?? null,
  });
  if (!posting.ok) {
    throw new CreditNotePostingFailedError(posting.reason);
  }

  return deps.repository.updateCreditNote(input.tenantId, creditNote.uuid, {
    status: CreditNoteStatus.Posted,
    journalEntryUuid: posting.journalEntryUuid,
    updatedBy: input.updatedBy ?? null,
  });
}

export interface ApplyCreditNoteInput {
  tenantId: bigint;
  userUuid: string;
  creditNoteUuid: string;
  updatedBy?: bigint | null;
}

/**
 * Applies a Posted Credit Note against its referenced Invoice (CRN-001, ADR-014 §2):
 * - atomically increments `Invoice.creditedAmount` (preserving `totalAmount`, INV-004);
 * - transitions Invoice status to `PAID` when settled or `PARTIALLY_PAID` when partially settled;
 * - transitions Credit Note POSTED -> APPLIED with `appliedAt`.
 */
export async function applyCreditNote(
  input: ApplyCreditNoteInput,
  deps: {
    repository: ISalesRepository;
    transactionRunner: ITransactionRunner;
    authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
    clock: IClock;
  },
): Promise<CreditNote> {
  await requireCreditNotePermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, CREDIT_NOTE_PERMISSIONS.apply);

  const creditNote = await deps.repository.findCreditNoteByUuid(input.tenantId, input.creditNoteUuid);
  if (!creditNote) {
    throw new CreditNoteNotFoundError(input.creditNoteUuid);
  }
  if (creditNote.status !== CreditNoteStatus.Posted) {
    throw new InvalidCreditNoteStatusTransitionError(creditNote.status, CreditNoteStatus.Applied);
  }

  const invoice = await deps.repository.findInvoiceById(input.tenantId, creditNote.invoiceId);
  if (!invoice) {
    throw new InvoiceNotFoundError(creditNote.invoiceId.toString());
  }
  if (!ELIGIBLE_INVOICE_STATUSES.has(invoice.status)) {
    throw new CreditNoteInvoiceNotEligibleError(invoice.uuid, invoice.status);
  }

  const remainingBalance = remainingInvoiceBalanceScaled(invoice);
  const totalScaled = scaled(creditNote.totalAmount, MONEY_SCALE);
  if (totalScaled > remainingBalance) {
    throw new CreditNoteExceedsInvoiceBalanceError(creditNote.totalAmount, formatMoney(remainingBalance));
  }

  const nextCreditedScaled = scaled(invoice.creditedAmount, MONEY_SCALE) + totalScaled;
  const settledScaled = scaled(invoice.paidAmount, MONEY_SCALE) + nextCreditedScaled;
  const invoiceTotalScaled = scaled(invoice.totalAmount, MONEY_SCALE);
  const nextInvoiceStatus = settledScaled >= invoiceTotalScaled ? InvoiceStatus.Paid : InvoiceStatus.PartiallyPaid;

  return deps.transactionRunner.run(async (tx) => {
    await deps.repository.updateInvoice(
      input.tenantId,
      invoice.uuid,
      {
        creditedAmount: formatMoney(nextCreditedScaled),
        status: nextInvoiceStatus,
        updatedBy: input.updatedBy ?? null,
      },
      tx,
    );
    return deps.repository.updateCreditNote(
      input.tenantId,
      creditNote.uuid,
      {
        status: CreditNoteStatus.Applied,
        appliedAt: deps.clock.now(),
        updatedBy: input.updatedBy ?? null,
      },
      tx,
    );
  });
}
