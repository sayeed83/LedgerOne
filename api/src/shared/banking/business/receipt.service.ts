import type {
  IAccountingBankAccountValidationContract,
  IAccountingJournalPostingContract,
} from "../../accounting/module.manifest";
import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { Receipt } from "../domain/entities/receipt.entity";
import { CreateReceiptAllocationProps } from "../domain/entities/receipt-allocation.entity";
import { BankAccountStatus } from "../domain/enums/bank-account-status.enum";
import { ReceiptPaymentMethod } from "../domain/enums/receipt-payment-method.enum";
import { ReceiptSourceType } from "../domain/enums/receipt-source-type.enum";
import { ReceiptStatus } from "../domain/enums/receipt-status.enum";
import {
  BankAccountNotFoundError,
  InvalidReceiptStatusTransitionError,
  ReceiptAllocationExceedsAmountError,
  ReceiptAlreadyExistsError,
  ReceiptBankAccountNotActiveError,
  ReceiptNotFoundError,
  ReceiptPostingFailedError,
  ReceiptValidationError,
} from "../domain/errors/banking.errors";
import { IBankingRepository } from "../domain/interfaces/banking-repository.interface";
import { IClock } from "../domain/interfaces/clock.interface";
import { RECEIPT_PERMISSIONS, requireReceiptPermission } from "./receipt-authorization";

const MONEY_SCALE = 4;
const UNSIGNED_DECIMAL = /^\d+(\.\d+)?$/;

function toScaled(value: string): bigint {
  const [whole = "0", fraction = ""] = value.split(".");
  return BigInt(`${whole}${fraction.padEnd(MONEY_SCALE, "0").slice(0, MONEY_SCALE)}`);
}

function formatMoney(value: bigint): string {
  const str = value.toString().padStart(MONEY_SCALE + 1, "0");
  return `${str.slice(0, -MONEY_SCALE)}.${str.slice(-MONEY_SCALE)}`;
}

function toUtcMidnight(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

export interface ReceiptAllocationInput {
  invoiceUuid: string;
  allocatedAmount: string;
}

export interface CreateReceiptInput {
  tenantId: bigint;
  userUuid: string;
  bankAccountUuid: string;
  receiptNumber: string;
  receiptDate: Date;
  sourceType: ReceiptSourceType;
  customerUuid?: string | null;
  counterAccountUuid: string;
  collectionUuid?: string | null;
  paymentMethod: ReceiptPaymentMethod;
  amount: string;
  referenceNumber?: string | null;
  notes?: string | null;
  allocations?: ReceiptAllocationInput[];
  createdBy?: bigint | null;
}

/**
 * Records a Draft Receipt Voucher (Ch.62, RCP-001/RCP-002, §62.8, §62.12, ADR-025):
 * - validates Bank Account exists and is Active (RCP-001, Ch.62.8);
 * - enforces positive amount (Ch.62.8);
 * - validates Customer-sourced Receipts specify customerUuid and allocations sum <= amount (RCP-002);
 * - validates counter GL Account is Active and posting in the same Company.
 */
export async function createReceipt(
  input: CreateReceiptInput,
  deps: {
    repository: IBankingRepository;
    authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
    accountingValidation: IAccountingBankAccountValidationContract;
  },
): Promise<Receipt> {
  await requireReceiptPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    RECEIPT_PERMISSIONS.create,
  );

  const receiptNumber = input.receiptNumber.trim();
  if (!receiptNumber) {
    throw new ReceiptValidationError("Receipt number is required.");
  }
  if (!UNSIGNED_DECIMAL.test(input.amount) || toScaled(input.amount) <= 0n) {
    throw new ReceiptValidationError(`Receipt amount '${input.amount}' must be greater than zero (Ch.62.8).`);
  }

  const bankAccount = await deps.repository.findBankAccountByUuid(input.tenantId, input.bankAccountUuid);
  if (!bankAccount) {
    throw new BankAccountNotFoundError(input.bankAccountUuid);
  }
  if (bankAccount.status !== BankAccountStatus.Active) {
    throw new ReceiptBankAccountNotActiveError(bankAccount.uuid, bankAccount.status);
  }

  const existing = await deps.repository.findReceiptByNumber(input.tenantId, bankAccount.companyUuid, receiptNumber);
  if (existing) {
    throw new ReceiptAlreadyExistsError(bankAccount.companyUuid, receiptNumber);
  }

  if (input.sourceType === ReceiptSourceType.Customer && !input.customerUuid) {
    throw new ReceiptValidationError("A customerUuid is required for CUSTOMER-sourced Receipts.");
  }

  const counterFacts = await deps.accountingValidation.getAccountFacts({
    tenantId: input.tenantId,
    companyUuid: bankAccount.companyUuid,
    accountUuid: input.counterAccountUuid,
  });
  if (!counterFacts || !counterFacts.companyMatches || counterFacts.status !== "ACTIVE" || !counterFacts.isPostingAccount) {
    throw new ReceiptValidationError("Counter GL Account must be an Active, posting account in the same Company.");
  }

  const amountScaled = toScaled(input.amount);
  const seenInvoices = new Set<string>();
  const preparedAllocations: CreateReceiptAllocationProps[] = [];
  let allocatedScaled = 0n;

  for (const alloc of input.allocations ?? []) {
    if (seenInvoices.has(alloc.invoiceUuid)) {
      throw new ReceiptValidationError(`Duplicate Invoice allocation '${alloc.invoiceUuid}'.`);
    }
    seenInvoices.add(alloc.invoiceUuid);

    if (!UNSIGNED_DECIMAL.test(alloc.allocatedAmount) || toScaled(alloc.allocatedAmount) <= 0n) {
      throw new ReceiptValidationError(`Allocated amount '${alloc.allocatedAmount}' must be greater than zero.`);
    }
    const allocScaled = toScaled(alloc.allocatedAmount);
    allocatedScaled += allocScaled;
    preparedAllocations.push({
      invoiceUuid: alloc.invoiceUuid,
      allocatedAmount: formatMoney(allocScaled),
      createdBy: input.createdBy ?? null,
    });
  }

  if (allocatedScaled > amountScaled) {
    throw new ReceiptAllocationExceedsAmountError(formatMoney(allocatedScaled), formatMoney(amountScaled));
  }

  return deps.repository.createReceipt(
    input.tenantId,
    {
      companyUuid: bankAccount.companyUuid,
      bankAccountId: bankAccount.id,
      receiptNumber,
      receiptDate: toUtcMidnight(input.receiptDate),
      currencyUuid: bankAccount.currencyUuid,
      sourceType: input.sourceType,
      customerUuid: input.sourceType === ReceiptSourceType.Customer ? input.customerUuid ?? null : null,
      counterAccountUuid: input.counterAccountUuid,
      collectionUuid: input.collectionUuid ?? null,
      paymentMethod: input.paymentMethod,
      amount: formatMoney(amountScaled),
      referenceNumber: input.referenceNumber?.trim() || null,
      notes: input.notes?.trim() || null,
      createdBy: input.createdBy ?? null,
    },
    preparedAllocations,
  );
}

export async function getReceipt(
  input: { tenantId: bigint; userUuid: string; receiptUuid: string },
  deps: { repository: IBankingRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<Receipt> {
  await requireReceiptPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    RECEIPT_PERMISSIONS.view,
  );
  const receipt = await deps.repository.findReceiptByUuid(input.tenantId, input.receiptUuid);
  if (!receipt) {
    throw new ReceiptNotFoundError(input.receiptUuid);
  }
  return receipt;
}

export async function listReceiptsByCompany(
  input: { tenantId: bigint; userUuid: string; companyUuid: string },
  deps: { repository: IBankingRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<Receipt[]> {
  await requireReceiptPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    RECEIPT_PERMISSIONS.view,
  );
  return deps.repository.listReceiptsByCompany(input.tenantId, input.companyUuid);
}

/**
 * Posts a Draft Receipt Voucher (RCP-001, RCP-003, ADR-025):
 * - re-checks Bank Account is Active;
 * - posts balanced Journal Entry: Debit Bank Account GL, Credit Counter Account (AR or Income/Other);
 * - marks Receipt POSTED (immutable) with `journalEntryUuid` and `postedAt`.
 */
export async function postReceipt(
  input: { tenantId: bigint; userUuid: string; receiptUuid: string; updatedBy?: bigint | null },
  deps: {
    repository: IBankingRepository;
    authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
    accountingJournalPosting: IAccountingJournalPostingContract;
    clock: IClock;
  },
): Promise<Receipt> {
  await requireReceiptPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    RECEIPT_PERMISSIONS.post,
  );

  const receipt = await deps.repository.findReceiptByUuid(input.tenantId, input.receiptUuid);
  if (!receipt) {
    throw new ReceiptNotFoundError(input.receiptUuid);
  }
  if (receipt.status !== ReceiptStatus.Draft) {
    throw new InvalidReceiptStatusTransitionError(receipt.status, ReceiptStatus.Posted);
  }

  const bankAccount = await deps.repository.findBankAccountById(input.tenantId, receipt.bankAccountId);
  if (!bankAccount) {
    throw new BankAccountNotFoundError(receipt.bankAccountId.toString());
  }
  if (bankAccount.status !== BankAccountStatus.Active) {
    throw new ReceiptBankAccountNotActiveError(bankAccount.uuid, bankAccount.status);
  }

  const posting = await deps.accountingJournalPosting.createAndPostJournalEntry({
    tenantId: input.tenantId,
    companyUuid: receipt.companyUuid,
    postingDate: receipt.receiptDate,
    narration: `Receipt ${receipt.receiptNumber} (${receipt.sourceType}) into ${bankAccount.accountName}`,
    lines: [
      { accountUuid: bankAccount.accountUuid, debitAmount: receipt.amount, creditAmount: "0" },
      { accountUuid: receipt.counterAccountUuid, debitAmount: "0", creditAmount: receipt.amount },
    ],
    createdBy: input.updatedBy ?? null,
  });
  if (!posting.ok) {
    throw new ReceiptPostingFailedError(posting.reason);
  }

  return deps.repository.updateReceipt(input.tenantId, receipt.uuid, {
    status: ReceiptStatus.Posted,
    journalEntryUuid: posting.journalEntryUuid,
    postedAt: deps.clock.now(),
    updatedBy: input.updatedBy ?? null,
  });
}
