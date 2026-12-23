import type { IAccountingJournalPostingContract } from "../../accounting/module.manifest";
import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { Collection } from "../domain/entities/collection.entity";
import { CreateCollectionAllocationProps } from "../domain/entities/collection-allocation.entity";
import { Invoice } from "../domain/entities/invoice.entity";
import { InvoiceStatus } from "../domain/enums/invoice-status.enum";
import { PaymentMethod } from "../domain/enums/payment-method.enum";
import {
  CollectionAllocationExceedsAvailableError,
  CollectionAllocationExceedsInvoiceBalanceError,
  CollectionAlreadyExistsError,
  CollectionInvoiceMismatchError,
  CollectionNotFoundError,
  CollectionPostingFailedError,
  CustomerNotFoundError,
  InvalidCollectionAmountError,
} from "../domain/errors/sales.errors";
import { IClock } from "../domain/interfaces/clock.interface";
import { ISalesRepository } from "../domain/interfaces/sales-repository.interface";
import { ITransactionRunner } from "../domain/interfaces/transaction-runner.interface";
import { fromCalendarDate, isNonNegativeDecimalString, toCalendarDate } from "./price-list-line-rules";
import { COLLECTION_PERMISSIONS, requireCollectionPermission } from "./collection-authorization";

const MONEY_SCALE = 4;
const MS_PER_DAY = 86_400_000;

function scaled(value: string): bigint {
  const [whole, fraction = ""] = value.split(".");
  return BigInt(`${whole}${fraction.padEnd(MONEY_SCALE, "0").slice(0, MONEY_SCALE)}`);
}

function formatMoney(value: bigint): string {
  const str = value.toString().padStart(MONEY_SCALE + 1, "0");
  return `${str.slice(0, -MONEY_SCALE)}.${str.slice(-MONEY_SCALE)}`;
}

const ELIGIBLE_INVOICE_STATUSES = new Set<InvoiceStatus>([InvoiceStatus.Posted, InvoiceStatus.PartiallyPaid]);

function remainingBalanceScaled(invoice: Invoice): bigint {
  return scaled(invoice.totalAmount) - scaled(invoice.paidAmount) - scaled(invoice.creditedAmount);
}

export interface AllocationInput {
  invoiceUuid: string;
  allocatedAmount: string;
}

export interface CreateCollectionInput {
  tenantId: bigint;
  userUuid: string;
  companyUuid: string;
  customerUuid: string;
  collectionNumber: string;
  currencyUuid: string;
  collectionDate: Date;
  paymentMethod: PaymentMethod;
  totalAmount: string;
  referenceNumber?: string | null;
  receiptVoucherUuid?: string | null;
  cashOrBankAccountUuid: string;
  receivableAccountUuid: string;
  notes?: string | null;
  allocations?: AllocationInput[];
  createdBy?: bigint | null;
}

async function prepareAllocations(
  tenantId: bigint,
  companyUuid: string,
  customerId: bigint,
  inputs: AllocationInput[],
  availableScaled: bigint,
  existingInvoiceIds: Set<bigint>,
  now: Date,
  createdBy: bigint | null,
  repository: ISalesRepository,
): Promise<{
  prepared: CreateCollectionAllocationProps[];
  invoiceUpdates: { uuid: string; nextPaidAmount: string; nextStatus: InvoiceStatus }[];
  totalAllocatedScaled: bigint;
}> {
  const seen = new Set<string>();
  const prepared: CreateCollectionAllocationProps[] = [];
  const invoiceUpdates: { uuid: string; nextPaidAmount: string; nextStatus: InvoiceStatus }[] = [];
  let totalAllocatedScaled = 0n;

  for (const item of inputs) {
    if (seen.has(item.invoiceUuid)) {
      throw new InvalidCollectionAmountError(`Duplicate Invoice '${item.invoiceUuid}' in Collection allocations.`);
    }
    seen.add(item.invoiceUuid);

    if (!isNonNegativeDecimalString(item.allocatedAmount) || scaled(item.allocatedAmount) <= 0n) {
      throw new InvalidCollectionAmountError(`Allocation amount '${item.allocatedAmount}' must be greater than zero.`);
    }

    const invoice = await repository.findInvoiceByUuid(tenantId, item.invoiceUuid);
    if (
      !invoice ||
      invoice.companyUuid !== companyUuid ||
      invoice.customerId !== customerId ||
      !ELIGIBLE_INVOICE_STATUSES.has(invoice.status)
    ) {
      throw new CollectionInvoiceMismatchError(item.invoiceUuid);
    }
    if (existingInvoiceIds.has(invoice.id)) {
      throw new InvalidCollectionAmountError(`Invoice '${item.invoiceUuid}' is already allocated on this Collection.`);
    }

    const requested = scaled(item.allocatedAmount);
    const remaining = remainingBalanceScaled(invoice);
    if (requested > remaining) {
      throw new CollectionAllocationExceedsInvoiceBalanceError(invoice.uuid, item.allocatedAmount, formatMoney(remaining));
    }

    const nextPaidScaled = scaled(invoice.paidAmount) + requested;
    const nextSettledScaled = nextPaidScaled + scaled(invoice.creditedAmount);
    const nextStatus = nextSettledScaled >= scaled(invoice.totalAmount) ? InvoiceStatus.Paid : InvoiceStatus.PartiallyPaid;

    totalAllocatedScaled += requested;
    prepared.push({
      invoiceId: invoice.id,
      allocatedAmount: formatMoney(requested),
      allocatedAt: now,
      createdBy,
    });
    invoiceUpdates.push({ uuid: invoice.uuid, nextPaidAmount: formatMoney(nextPaidScaled), nextStatus });
  }

  if (totalAllocatedScaled > availableScaled) {
    throw new CollectionAllocationExceedsAvailableError(formatMoney(totalAllocatedScaled), formatMoney(availableScaled));
  }

  return { prepared, invoiceUpdates, totalAllocatedScaled };
}

/**
 * Records a Customer payment Collection (Ch.53, COL-001–COL-003, §53.14, ADR-016):
 * - validates optional initial allocations against Invoice balances (COL-001/COL-002);
 * - keeps any unallocated remainder as on-account credit (COL-003);
 * - posts a balanced Journal Entry (Debit Cash/Bank, Credit AR);
 * - updates each allocated Invoice's `paidAmount` and `status` atomically.
 */
export async function createCollection(
  input: CreateCollectionInput,
  deps: {
    repository: ISalesRepository;
    transactionRunner: ITransactionRunner;
    authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
    accountingJournalPosting: IAccountingJournalPostingContract;
    clock: IClock;
  },
): Promise<Collection> {
  await requireCollectionPermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, COLLECTION_PERMISSIONS.create);

  if (!isNonNegativeDecimalString(input.totalAmount) || scaled(input.totalAmount) <= 0n) {
    throw new InvalidCollectionAmountError(`Collection totalAmount '${input.totalAmount}' must be greater than zero.`);
  }

  const customer = await deps.repository.findCustomerByUuid(input.tenantId, input.customerUuid);
  if (!customer || customer.companyUuid !== input.companyUuid) {
    throw new CustomerNotFoundError(input.customerUuid);
  }

  const existing = await deps.repository.findCollectionByNumber(input.tenantId, input.companyUuid, input.collectionNumber);
  if (existing) {
    throw new CollectionAlreadyExistsError(input.companyUuid, input.collectionNumber);
  }

  const totalScaled = scaled(input.totalAmount);
  const now = deps.clock.now();
  const { prepared, invoiceUpdates, totalAllocatedScaled } = await prepareAllocations(
    input.tenantId,
    input.companyUuid,
    customer.id,
    input.allocations ?? [],
    totalScaled,
    new Set(),
    now,
    input.createdBy ?? null,
    deps.repository,
  );

  const postingDate = fromCalendarDate(toCalendarDate(input.collectionDate));
  const posting = await deps.accountingJournalPosting.createAndPostJournalEntry({
    tenantId: input.tenantId,
    companyUuid: input.companyUuid,
    postingDate,
    narration: `Customer Collection ${input.collectionNumber} (${input.paymentMethod})`,
    lines: [
      { accountUuid: input.cashOrBankAccountUuid, debitAmount: formatMoney(totalScaled), creditAmount: "0" },
      { accountUuid: input.receivableAccountUuid, debitAmount: "0", creditAmount: formatMoney(totalScaled) },
    ],
    createdBy: input.createdBy ?? null,
  });
  if (!posting.ok) {
    throw new CollectionPostingFailedError(posting.reason);
  }

  const unallocatedScaled = totalScaled - totalAllocatedScaled;

  return deps.transactionRunner.run(async (tx) => {
    for (const update of invoiceUpdates) {
      await deps.repository.updateInvoice(
        input.tenantId,
        update.uuid,
        { paidAmount: update.nextPaidAmount, status: update.nextStatus, updatedBy: input.createdBy ?? null },
        tx,
      );
    }

    return deps.repository.createCollection(
      input.tenantId,
      {
        companyUuid: input.companyUuid,
        customerId: customer.id,
        collectionNumber: input.collectionNumber,
        currencyUuid: input.currencyUuid,
        collectionDate: postingDate,
        paymentMethod: input.paymentMethod,
        totalAmount: formatMoney(totalScaled),
        allocatedAmount: formatMoney(totalAllocatedScaled),
        unallocatedAmount: formatMoney(unallocatedScaled),
        referenceNumber: input.referenceNumber ?? null,
        receiptVoucherUuid: input.receiptVoucherUuid ?? null,
        journalEntryUuid: posting.journalEntryUuid,
        notes: input.notes ?? null,
        createdBy: input.createdBy ?? null,
      },
      prepared,
      tx,
    );
  });
}

/** Allocates additional on-account credit from an existing Collection to Invoices (COL-001–COL-003). */
export async function allocateCollection(
  input: {
    tenantId: bigint;
    userUuid: string;
    collectionUuid: string;
    allocations: AllocationInput[];
    updatedBy?: bigint | null;
  },
  deps: {
    repository: ISalesRepository;
    transactionRunner: ITransactionRunner;
    authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
    clock: IClock;
  },
): Promise<Collection> {
  await requireCollectionPermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, COLLECTION_PERMISSIONS.allocate);

  if (input.allocations.length === 0) {
    throw new InvalidCollectionAmountError("Provide at least one Invoice allocation.");
  }

  const collection = await deps.repository.findCollectionByUuid(input.tenantId, input.collectionUuid);
  if (!collection) {
    throw new CollectionNotFoundError(input.collectionUuid);
  }

  const unallocatedScaled = scaled(collection.unallocatedAmount);
  const existingInvoiceIds = new Set(collection.allocations.map((a) => a.invoiceId));
  const { prepared, invoiceUpdates, totalAllocatedScaled } = await prepareAllocations(
    input.tenantId,
    collection.companyUuid,
    collection.customerId,
    input.allocations,
    unallocatedScaled,
    existingInvoiceIds,
    deps.clock.now(),
    input.updatedBy ?? null,
    deps.repository,
  );

  const nextAllocatedScaled = scaled(collection.allocatedAmount) + totalAllocatedScaled;
  const nextUnallocatedScaled = unallocatedScaled - totalAllocatedScaled;

  return deps.transactionRunner.run(async (tx) => {
    for (const update of invoiceUpdates) {
      await deps.repository.updateInvoice(
        input.tenantId,
        update.uuid,
        { paidAmount: update.nextPaidAmount, status: update.nextStatus, updatedBy: input.updatedBy ?? null },
        tx,
      );
    }
    await deps.repository.addCollectionAllocations(input.tenantId, collection.id, prepared, tx);
    return deps.repository.updateCollection(
      input.tenantId,
      collection.uuid,
      {
        allocatedAmount: formatMoney(nextAllocatedScaled),
        unallocatedAmount: formatMoney(nextUnallocatedScaled),
        updatedBy: input.updatedBy ?? null,
      },
      tx,
    );
  });
}

export async function getCollection(
  input: { tenantId: bigint; userUuid: string; collectionUuid: string },
  deps: { repository: ISalesRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<Collection> {
  await requireCollectionPermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, COLLECTION_PERMISSIONS.view);
  const collection = await deps.repository.findCollectionByUuid(input.tenantId, input.collectionUuid);
  if (!collection) {
    throw new CollectionNotFoundError(input.collectionUuid);
  }
  return collection;
}

export async function listCollectionsByCompany(
  input: { tenantId: bigint; userUuid: string; companyUuid: string; customerUuid?: string },
  deps: { repository: ISalesRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<Collection[]> {
  await requireCollectionPermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, COLLECTION_PERMISSIONS.view);
  if (input.customerUuid) {
    const customer = await deps.repository.findCustomerByUuid(input.tenantId, input.customerUuid);
    if (!customer) {
      throw new CustomerNotFoundError(input.customerUuid);
    }
    return deps.repository.listCollectionsByCustomer(input.tenantId, customer.id);
  }
  return deps.repository.listCollectionsByCompany(input.tenantId, input.companyUuid);
}

export interface ArAgingItem {
  invoiceUuid: string;
  invoiceNumber: string;
  dueDate: string;
  daysOverdue: number;
  bucket: "current" | "days1To30" | "days31To60" | "days61To90" | "days90Plus";
  outstandingAmount: string;
}

export interface ArAgingReport {
  asOfDate: string;
  current: string;
  days1To30: string;
  days31To60: string;
  days61To90: string;
  days90Plus: string;
  totalOutstanding: string;
  items: ArAgingItem[];
}

/** Accounts Receivable aging analysis grouped by days overdue (Ch.53.16). */
export async function getArAging(
  input: { tenantId: bigint; userUuid: string; companyUuid: string; asOfDate: Date },
  deps: { repository: ISalesRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<ArAgingReport> {
  await requireCollectionPermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, COLLECTION_PERMISSIONS.view);

  const invoices = await deps.repository.listInvoicesByCompany(input.tenantId, input.companyUuid);
  const asOfMidnight = fromCalendarDate(toCalendarDate(input.asOfDate));

  let current = 0n;
  let days1To30 = 0n;
  let days31To60 = 0n;
  let days61To90 = 0n;
  let days90Plus = 0n;
  const items: ArAgingItem[] = [];

  for (const invoice of invoices) {
    if (!ELIGIBLE_INVOICE_STATUSES.has(invoice.status)) continue;
    const outstanding = remainingBalanceScaled(invoice);
    if (outstanding <= 0n) continue;

    const dueMidnight = fromCalendarDate(toCalendarDate(invoice.dueDate));
    const daysOverdue = Math.max(0, Math.floor((asOfMidnight.getTime() - dueMidnight.getTime()) / MS_PER_DAY));

    let bucket: ArAgingItem["bucket"];
    if (daysOverdue === 0) {
      bucket = "current";
      current += outstanding;
    } else if (daysOverdue <= 30) {
      bucket = "days1To30";
      days1To30 += outstanding;
    } else if (daysOverdue <= 60) {
      bucket = "days31To60";
      days31To60 += outstanding;
    } else if (daysOverdue <= 90) {
      bucket = "days61To90";
      days61To90 += outstanding;
    } else {
      bucket = "days90Plus";
      days90Plus += outstanding;
    }

    items.push({
      invoiceUuid: invoice.uuid,
      invoiceNumber: invoice.invoiceNumber,
      dueDate: toCalendarDate(invoice.dueDate),
      daysOverdue,
      bucket,
      outstandingAmount: formatMoney(outstanding),
    });
  }

  const totalOutstanding = current + days1To30 + days31To60 + days61To90 + days90Plus;
  return {
    asOfDate: toCalendarDate(asOfMidnight),
    current: formatMoney(current),
    days1To30: formatMoney(days1To30),
    days31To60: formatMoney(days31To60),
    days61To90: formatMoney(days61To90),
    days90Plus: formatMoney(days90Plus),
    totalOutstanding: formatMoney(totalOutstanding),
    items,
  };
}
