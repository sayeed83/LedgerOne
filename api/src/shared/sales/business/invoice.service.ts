import type { IAccountingJournalPostingContract } from "../../accounting/module.manifest";
import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { Invoice } from "../domain/entities/invoice.entity";
import { CreateInvoiceLineProps } from "../domain/entities/invoice-line.entity";
import { InvoiceStatus } from "../domain/enums/invoice-status.enum";
import { SalesOrderStatus } from "../domain/enums/sales-order-status.enum";
import {
  CreditLimitExceededError,
  CustomerNotFoundError,
  DeliveryNotFoundError,
  InvalidInvoiceLineError,
  InvalidInvoiceStatusTransitionError,
  InvoiceAlreadyExistsError,
  InvoiceNotFoundError,
  InvoiceOrderNotEligibleError,
  InvoicePostingFailedError,
  InvoiceQuantityExceedsRemainingError,
  SalesOrderNotFoundError,
} from "../domain/errors/sales.errors";
import { ISalesRepository } from "../domain/interfaces/sales-repository.interface";
import { ITransactionRunner } from "../domain/interfaces/transaction-runner.interface";
import { fromCalendarDate, isNonNegativeDecimalString, toCalendarDate } from "./price-list-line-rules";
import { INVOICE_PERMISSIONS, requireInvoicePermission } from "./invoice-authorization";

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

function addDays(dateIso: string, days: number): Date {
  const date = fromCalendarDate(dateIso);
  date.setUTCDate(date.getUTCDate() + days);
  return date;
}

const ELIGIBLE_ORDER_STATUSES = new Set<SalesOrderStatus>([
  SalesOrderStatus.Confirmed,
  SalesOrderStatus.PartiallyDelivered,
  SalesOrderStatus.Delivered,
]);

export interface InvoiceLineInput {
  salesOrderLineUuid: string;
  quantity: string;
  taxRate?: string;
  description?: string | null;
}

export interface CreateInvoiceInput {
  tenantId: bigint;
  userUuid: string;
  salesOrderUuid: string;
  deliveryUuid?: string | null;
  invoiceNumber: string;
  postingDate: Date;
  dueDate?: Date | null;
  notes?: string | null;
  lines: InvoiceLineInput[];
  createdBy?: bigint | null;
}

export async function createInvoice(
  input: CreateInvoiceInput,
  deps: { repository: ISalesRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<Invoice> {
  await requireInvoicePermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, INVOICE_PERMISSIONS.create);

  if (input.lines.length === 0) {
    throw new InvalidInvoiceLineError("An Invoice must include at least one line item.");
  }

  const order = await deps.repository.findSalesOrderByUuid(input.tenantId, input.salesOrderUuid);
  if (!order) {
    throw new SalesOrderNotFoundError(input.salesOrderUuid);
  }
  if (!ELIGIBLE_ORDER_STATUSES.has(order.status)) {
    throw new InvoiceOrderNotEligibleError(order.uuid, order.status);
  }

  let deliveryId: bigint | null = null;
  if (input.deliveryUuid) {
    const delivery = await deps.repository.findDeliveryByUuid(input.tenantId, input.deliveryUuid);
    if (!delivery) {
      throw new DeliveryNotFoundError(input.deliveryUuid);
    }
    if (delivery.salesOrderId !== order.id) {
      throw new InvalidInvoiceLineError("Selected Delivery does not belong to the specified Sales Order.");
    }
    deliveryId = delivery.id;
  }

  const existing = await deps.repository.findInvoiceByNumber(input.tenantId, order.companyUuid, input.invoiceNumber);
  if (existing) {
    throw new InvoiceAlreadyExistsError(order.companyUuid, input.invoiceNumber);
  }

  const customers = await deps.repository.listCustomersByCompany(input.tenantId, order.companyUuid);
  const customer = customers.find((c) => c.id === order.customerId);
  if (!customer) {
    throw new CustomerNotFoundError(order.customerId.toString());
  }

  const orderLineByUuid = new Map(order.lines.map((line) => [line.uuid, line]));
  const seen = new Set<string>();
  const preparedLines: CreateInvoiceLineProps[] = [];

  let subtotalScaled = 0n;
  let taxScaled = 0n;

  for (const item of input.lines) {
    if (seen.has(item.salesOrderLineUuid)) {
      throw new InvalidInvoiceLineError(`Duplicate Sales Order line '${item.salesOrderLineUuid}' in Invoice.`);
    }
    seen.add(item.salesOrderLineUuid);

    if (!isNonNegativeDecimalString(item.quantity) || scaled(item.quantity, QTY_SCALE) <= 0n) {
      throw new InvalidInvoiceLineError(`Invoice quantity '${item.quantity}' must be greater than zero.`);
    }
    const taxRateStr = item.taxRate ?? "0";
    if (!isNonNegativeDecimalString(taxRateStr)) {
      throw new InvalidInvoiceLineError(`Invoice tax rate '${taxRateStr}' must be non-negative.`);
    }

    const orderLine = orderLineByUuid.get(item.salesOrderLineUuid);
    if (!orderLine) {
      throw new InvalidInvoiceLineError(`Sales Order line '${item.salesOrderLineUuid}' does not belong to this order.`);
    }

    const requested = scaled(item.quantity, QTY_SCALE);
    const remaining = scaled(orderLine.quantityOrdered, QTY_SCALE) - scaled(orderLine.quantityInvoiced, QTY_SCALE);
    if (requested > remaining) {
      throw new InvoiceQuantityExceedsRemainingError(orderLine.uuid, item.quantity, formatQty(remaining));
    }

    const unitPriceScaled = scaled(orderLine.unitPrice, MONEY_SCALE);
    const lineSubtotal = divRoundHalfUp(requested * unitPriceScaled, 10n ** BigInt(QTY_SCALE));
    const rateScaled = scaled(taxRateStr, RATE_SCALE);
    const lineTax = divRoundHalfUp(lineSubtotal * rateScaled, 100n * 10n ** BigInt(RATE_SCALE));
    const lineTotal = lineSubtotal + lineTax;

    subtotalScaled += lineSubtotal;
    taxScaled += lineTax;

    preparedLines.push({
      salesOrderLineId: orderLine.id,
      productUuid: orderLine.productUuid,
      quantity: item.quantity,
      unitPrice: orderLine.unitPrice,
      lineSubtotal: formatMoney(lineSubtotal),
      taxRate: taxRateStr,
      taxAmount: formatMoney(lineTax),
      lineTotal: formatMoney(lineTotal),
      description: item.description ?? orderLine.description,
      createdBy: input.createdBy ?? null,
    });
  }

  const totalScaled = subtotalScaled + taxScaled;
  const postingDateIso = toCalendarDate(input.postingDate);
  const dueDate = input.dueDate
    ? fromCalendarDate(toCalendarDate(input.dueDate))
    : addDays(postingDateIso, parsePaymentTermsDays(customer.paymentTerms));

  return deps.repository.createInvoice(
    input.tenantId,
    {
      companyUuid: order.companyUuid,
      customerId: order.customerId,
      salesOrderId: order.id,
      deliveryId,
      invoiceNumber: input.invoiceNumber,
      currencyUuid: order.currencyUuid,
      postingDate: fromCalendarDate(postingDateIso),
      dueDate,
      subtotalAmount: formatMoney(subtotalScaled),
      taxAmount: formatMoney(taxScaled),
      totalAmount: formatMoney(totalScaled),
      notes: input.notes ?? null,
      createdBy: input.createdBy ?? null,
    },
    preparedLines,
  );
}

export async function getInvoice(
  input: { tenantId: bigint; userUuid: string; invoiceUuid: string },
  deps: { repository: ISalesRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<Invoice> {
  await requireInvoicePermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, INVOICE_PERMISSIONS.view);
  const invoice = await deps.repository.findInvoiceByUuid(input.tenantId, input.invoiceUuid);
  if (!invoice) {
    throw new InvoiceNotFoundError(input.invoiceUuid);
  }
  return invoice;
}

export async function listInvoicesByCompany(
  input: { tenantId: bigint; userUuid: string; companyUuid: string; salesOrderUuid?: string },
  deps: { repository: ISalesRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<Invoice[]> {
  await requireInvoicePermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, INVOICE_PERMISSIONS.view);
  if (input.salesOrderUuid) {
    const order = await deps.repository.findSalesOrderByUuid(input.tenantId, input.salesOrderUuid);
    if (!order) {
      throw new SalesOrderNotFoundError(input.salesOrderUuid);
    }
    return deps.repository.listInvoicesBySalesOrder(input.tenantId, order.id);
  }
  return deps.repository.listInvoicesByCompany(input.tenantId, input.companyUuid);
}

export interface PostInvoiceInput {
  tenantId: bigint;
  userUuid: string;
  invoiceUuid: string;
  receivableAccountUuid: string;
  revenueAccountUuid: string;
  taxPayableAccountUuid?: string | null;
  allowCreditOverride?: boolean;
  updatedBy?: bigint | null;
}

/**
 * Posts a Draft Sales Invoice (INV-002, INV-004, §50.8, SO-003, ADR-013 §3):
 * - re-verifies Customer credit limit (unless overridden);
 * - posts balanced Journal Entry (Debit AR, Credit Revenue, Credit Tax Payable if tax > 0);
 * - marks Invoice POSTED (immutable) with `journalEntryUuid`;
 * - updates `SalesOrderLine.quantityInvoiced` and closes the Sales Order when fully delivered & invoiced.
 */
export async function postInvoice(
  input: PostInvoiceInput,
  deps: {
    repository: ISalesRepository;
    transactionRunner: ITransactionRunner;
    authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
    accountingJournalPosting: IAccountingJournalPostingContract;
  },
): Promise<Invoice> {
  await requireInvoicePermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, INVOICE_PERMISSIONS.post);

  const invoice = await deps.repository.findInvoiceByUuid(input.tenantId, input.invoiceUuid);
  if (!invoice) {
    throw new InvoiceNotFoundError(input.invoiceUuid);
  }
  if (invoice.status !== InvoiceStatus.Draft) {
    throw new InvalidInvoiceStatusTransitionError(invoice.status, InvoiceStatus.Posted);
  }

  const order = await deps.repository.findSalesOrderById(input.tenantId, invoice.salesOrderId);
  if (!order) {
    throw new SalesOrderNotFoundError(invoice.salesOrderId.toString());
  }

  const customers = await deps.repository.listCustomersByCompany(input.tenantId, invoice.companyUuid);
  const customer = customers.find((c) => c.id === invoice.customerId);
  if (!customer) {
    throw new CustomerNotFoundError(invoice.customerId.toString());
  }

  const totalScaled = scaled(invoice.totalAmount, MONEY_SCALE);
  const limitScaled = scaled(customer.creditLimit, MONEY_SCALE);
  if (totalScaled > limitScaled && !input.allowCreditOverride) {
    throw new CreditLimitExceededError(invoice.totalAmount, customer.creditLimit);
  }

  const orderLineById = new Map(order.lines.map((line) => [line.id, line]));
  const updatedInvoiced = new Map<bigint, bigint>();

  for (const line of invoice.lines) {
    const orderLine = orderLineById.get(line.salesOrderLineId);
    if (!orderLine) {
      throw new InvalidInvoiceLineError(`Sales Order line '${line.salesOrderLineId.toString()}' was not found.`);
    }
    const ordered = scaled(orderLine.quantityOrdered, QTY_SCALE);
    const current = scaled(orderLine.quantityInvoiced, QTY_SCALE);
    const qty = scaled(line.quantity, QTY_SCALE);
    if (qty > ordered - current) {
      throw new InvoiceQuantityExceedsRemainingError(orderLine.uuid, line.quantity, formatQty(ordered - current));
    }
    updatedInvoiced.set(orderLine.id, current + qty);
  }

  const taxAmountScaled = scaled(invoice.taxAmount, MONEY_SCALE);
  const journalLines = [
    { accountUuid: input.receivableAccountUuid, debitAmount: invoice.totalAmount, creditAmount: "0" },
    { accountUuid: input.revenueAccountUuid, debitAmount: "0", creditAmount: invoice.subtotalAmount },
  ];
  if (taxAmountScaled > 0n) {
    if (!input.taxPayableAccountUuid) {
      throw new InvoicePostingFailedError("A taxPayableAccountUuid is required when taxAmount is greater than zero.");
    }
    journalLines.push({ accountUuid: input.taxPayableAccountUuid, debitAmount: "0", creditAmount: invoice.taxAmount });
  }

  const posting = await deps.accountingJournalPosting.createAndPostJournalEntry({
    tenantId: input.tenantId,
    companyUuid: invoice.companyUuid,
    postingDate: invoice.postingDate,
    narration: `Sales Invoice ${invoice.invoiceNumber}`,
    lines: journalLines,
    createdBy: input.updatedBy ?? null,
  });
  if (!posting.ok) {
    throw new InvoicePostingFailedError(posting.reason);
  }

  const allDelivered = order.lines.every(
    (line) => scaled(line.quantityDelivered, QTY_SCALE) >= scaled(line.quantityOrdered, QTY_SCALE),
  );
  const allInvoiced = order.lines.every(
    (line) => (updatedInvoiced.get(line.id) ?? scaled(line.quantityInvoiced, QTY_SCALE)) >= scaled(line.quantityOrdered, QTY_SCALE),
  );

  const nextOrderStatus = allDelivered && allInvoiced ? SalesOrderStatus.Closed : allInvoiced ? SalesOrderStatus.Invoiced : order.status;

  return deps.transactionRunner.run(async (tx) => {
    for (const [lineId, qty] of updatedInvoiced.entries()) {
      await deps.repository.updateSalesOrderLineInvoiced(input.tenantId, lineId, formatQty(qty), tx);
    }
    if (nextOrderStatus !== order.status) {
      await deps.repository.updateSalesOrder(
        input.tenantId,
        order.uuid,
        { status: nextOrderStatus, updatedBy: input.updatedBy ?? null },
        undefined,
        tx,
      );
    }
    return deps.repository.updateInvoice(
      input.tenantId,
      invoice.uuid,
      { status: InvoiceStatus.Posted, journalEntryUuid: posting.journalEntryUuid, updatedBy: input.updatedBy ?? null },
      tx,
    );
  });
}
