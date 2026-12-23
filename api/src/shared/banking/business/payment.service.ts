import type {
  IAccountingBankAccountValidationContract,
  IAccountingJournalPostingContract,
} from "../../accounting/module.manifest";
import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { Payment } from "../domain/entities/payment.entity";
import { CreatePaymentAllocationProps } from "../domain/entities/payment-allocation.entity";
import { BankAccountStatus } from "../domain/enums/bank-account-status.enum";
import { PaymentRecipientType } from "../domain/enums/payment-recipient-type.enum";
import { PaymentStatus } from "../domain/enums/payment-status.enum";
import { ReceiptPaymentMethod } from "../domain/enums/receipt-payment-method.enum";
import {
  BankAccountNotFoundError,
  InvalidPaymentStatusTransitionError,
  PaymentAllocationExceedsAmountError,
  PaymentAlreadyExistsError,
  PaymentApprovalRequiredError,
  PaymentBankAccountNotActiveError,
  PaymentInsufficientBalanceError,
  PaymentNotFoundError,
  PaymentPostingFailedError,
  PaymentSelfApprovalError,
  PaymentValidationError,
} from "../domain/errors/banking.errors";
import { IBankingRepository } from "../domain/interfaces/banking-repository.interface";
import { IClock } from "../domain/interfaces/clock.interface";
import { PAYMENT_PERMISSIONS, requirePaymentPermission } from "./payment-authorization";

const MONEY_SCALE = 4;
const UNSIGNED_DECIMAL = /^\d+(\.\d+)?$/;
/** Default threshold above which Payments require approval (`PAY-003`, ADR-026 §2). */
export const DEFAULT_PAYMENT_APPROVAL_THRESHOLD = "1000.0000";

function toScaled(value: string): bigint {
  const negative = value.startsWith("-");
  const clean = negative ? value.slice(1) : value;
  const [whole = "0", fraction = ""] = clean.split(".");
  const scaled = BigInt(`${whole}${fraction.padEnd(MONEY_SCALE, "0").slice(0, MONEY_SCALE)}`);
  return negative ? -scaled : scaled;
}

function formatMoney(value: bigint): string {
  const negative = value < 0n;
  const abs = negative ? -value : value;
  const str = abs.toString().padStart(MONEY_SCALE + 1, "0");
  return `${negative ? "-" : ""}${str.slice(0, -MONEY_SCALE)}.${str.slice(-MONEY_SCALE)}`;
}

function toUtcMidnight(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

export interface PaymentAllocationInput {
  purchaseInvoiceUuid: string;
  allocatedAmount: string;
}

export interface CreatePaymentInput {
  tenantId: bigint;
  userUuid: string;
  bankAccountUuid: string;
  paymentNumber: string;
  paymentDate: Date;
  recipientType: PaymentRecipientType;
  vendorUuid?: string | null;
  employeeUuid?: string | null;
  counterAccountUuid: string;
  paymentMethod: ReceiptPaymentMethod;
  amount: string;
  allowOverdraft?: boolean;
  requiresApproval?: boolean;
  referenceNumber?: string | null;
  notes?: string | null;
  allocations?: PaymentAllocationInput[];
  createdBy?: bigint | null;
}

/**
 * Prepares a Draft Payment Voucher (Ch.63, PAY-001–PAY-003, ADR-026):
 * - validates Active Bank Account and sufficient balance unless `allowOverdraft` (PAY-001);
 * - enforces optional Purchase Invoice allocations sum <= amount (PAY-002);
 * - marks `requiresApproval = true` when amount exceeds default threshold ($1,000) or requested (PAY-003).
 */
export async function createPayment(
  input: CreatePaymentInput,
  deps: {
    repository: IBankingRepository;
    authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
    accountingValidation: IAccountingBankAccountValidationContract;
  },
): Promise<Payment> {
  await requirePaymentPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PAYMENT_PERMISSIONS.create,
  );

  const paymentNumber = input.paymentNumber.trim();
  if (!paymentNumber) {
    throw new PaymentValidationError("Payment number is required.");
  }
  if (!UNSIGNED_DECIMAL.test(input.amount) || toScaled(input.amount) <= 0n) {
    throw new PaymentValidationError(`Payment amount '${input.amount}' must be greater than zero (Ch.63.8).`);
  }

  const bankAccount = await deps.repository.findBankAccountByUuid(input.tenantId, input.bankAccountUuid);
  if (!bankAccount) {
    throw new BankAccountNotFoundError(input.bankAccountUuid);
  }
  if (bankAccount.status !== BankAccountStatus.Active) {
    throw new PaymentBankAccountNotActiveError(bankAccount.uuid, bankAccount.status);
  }

  const existing = await deps.repository.findPaymentByNumber(input.tenantId, bankAccount.companyUuid, paymentNumber);
  if (existing) {
    throw new PaymentAlreadyExistsError(bankAccount.companyUuid, paymentNumber);
  }

  if (input.recipientType === PaymentRecipientType.Vendor && !input.vendorUuid) {
    throw new PaymentValidationError("A vendorUuid is required for VENDOR-directed Payments.");
  }

  const allowOverdraft = input.allowOverdraft ?? false;
  const amountScaled = toScaled(input.amount);
  const bankFacts = await deps.accountingValidation.getAccountFacts({
    tenantId: input.tenantId,
    companyUuid: bankAccount.companyUuid,
    accountUuid: bankAccount.accountUuid,
  });
  if (!allowOverdraft && bankFacts && toScaled(bankFacts.currentBalance) < amountScaled) {
    throw new PaymentInsufficientBalanceError(bankFacts.currentBalance, formatMoney(amountScaled));
  }

  const counterFacts = await deps.accountingValidation.getAccountFacts({
    tenantId: input.tenantId,
    companyUuid: bankAccount.companyUuid,
    accountUuid: input.counterAccountUuid,
  });
  if (!counterFacts || !counterFacts.companyMatches || counterFacts.status !== "ACTIVE" || !counterFacts.isPostingAccount) {
    throw new PaymentValidationError("Counter GL Account must be an Active, posting account in the same Company.");
  }

  const seenInvoices = new Set<string>();
  const preparedAllocations: CreatePaymentAllocationProps[] = [];
  let allocatedScaled = 0n;

  for (const alloc of input.allocations ?? []) {
    if (seenInvoices.has(alloc.purchaseInvoiceUuid)) {
      throw new PaymentValidationError(`Duplicate Purchase Invoice allocation '${alloc.purchaseInvoiceUuid}'.`);
    }
    seenInvoices.add(alloc.purchaseInvoiceUuid);
    if (!UNSIGNED_DECIMAL.test(alloc.allocatedAmount) || toScaled(alloc.allocatedAmount) <= 0n) {
      throw new PaymentValidationError(`Allocated amount '${alloc.allocatedAmount}' must be greater than zero.`);
    }
    const allocScaled = toScaled(alloc.allocatedAmount);
    allocatedScaled += allocScaled;
    preparedAllocations.push({
      purchaseInvoiceUuid: alloc.purchaseInvoiceUuid,
      allocatedAmount: formatMoney(allocScaled),
      createdBy: input.createdBy ?? null,
    });
  }

  if (allocatedScaled > amountScaled) {
    throw new PaymentAllocationExceedsAmountError(formatMoney(allocatedScaled), formatMoney(amountScaled));
  }

  const requiresApproval =
    Boolean(input.requiresApproval) || amountScaled > toScaled(DEFAULT_PAYMENT_APPROVAL_THRESHOLD);

  return deps.repository.createPayment(
    input.tenantId,
    {
      companyUuid: bankAccount.companyUuid,
      bankAccountId: bankAccount.id,
      paymentNumber,
      paymentDate: toUtcMidnight(input.paymentDate),
      currencyUuid: bankAccount.currencyUuid,
      recipientType: input.recipientType,
      vendorUuid: input.recipientType === PaymentRecipientType.Vendor ? input.vendorUuid ?? null : null,
      employeeUuid: input.recipientType === PaymentRecipientType.Employee ? input.employeeUuid ?? null : null,
      counterAccountUuid: input.counterAccountUuid,
      paymentMethod: input.paymentMethod,
      amount: formatMoney(amountScaled),
      allowOverdraft,
      requiresApproval,
      initiatorUserUuid: input.userUuid,
      referenceNumber: input.referenceNumber?.trim() || null,
      notes: input.notes?.trim() || null,
      createdBy: input.createdBy ?? null,
    },
    preparedAllocations,
  );
}

export async function getPayment(
  input: { tenantId: bigint; userUuid: string; paymentUuid: string },
  deps: { repository: IBankingRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<Payment> {
  await requirePaymentPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PAYMENT_PERMISSIONS.view,
  );
  const payment = await deps.repository.findPaymentByUuid(input.tenantId, input.paymentUuid);
  if (!payment) {
    throw new PaymentNotFoundError(input.paymentUuid);
  }
  return payment;
}

export async function listPaymentsByCompany(
  input: { tenantId: bigint; userUuid: string; companyUuid: string },
  deps: { repository: IBankingRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<Payment[]> {
  await requirePaymentPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PAYMENT_PERMISSIONS.view,
  );
  return deps.repository.listPaymentsByCompany(input.tenantId, input.companyUuid);
}

export async function submitPayment(
  input: { tenantId: bigint; userUuid: string; paymentUuid: string; updatedBy?: bigint | null },
  deps: { repository: IBankingRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract; clock: IClock },
): Promise<Payment> {
  await requirePaymentPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PAYMENT_PERMISSIONS.submit,
  );
  const payment = await deps.repository.findPaymentByUuid(input.tenantId, input.paymentUuid);
  if (!payment) {
    throw new PaymentNotFoundError(input.paymentUuid);
  }
  if (payment.status !== PaymentStatus.Draft) {
    throw new InvalidPaymentStatusTransitionError(payment.status, PaymentStatus.PendingApproval);
  }
  return deps.repository.updatePayment(input.tenantId, payment.uuid, {
    status: PaymentStatus.PendingApproval,
    submittedAt: deps.clock.now(),
    updatedBy: input.updatedBy ?? null,
  });
}

export async function approvePayment(
  input: { tenantId: bigint; userUuid: string; paymentUuid: string; updatedBy?: bigint | null },
  deps: { repository: IBankingRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract; clock: IClock },
): Promise<Payment> {
  await requirePaymentPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PAYMENT_PERMISSIONS.approve,
  );
  const payment = await deps.repository.findPaymentByUuid(input.tenantId, input.paymentUuid);
  if (!payment) {
    throw new PaymentNotFoundError(input.paymentUuid);
  }
  if (payment.status !== PaymentStatus.PendingApproval) {
    throw new InvalidPaymentStatusTransitionError(payment.status, PaymentStatus.Approved);
  }
  if (payment.initiatorUserUuid === input.userUuid) {
    throw new PaymentSelfApprovalError(input.userUuid);
  }
  return deps.repository.updatePayment(input.tenantId, payment.uuid, {
    status: PaymentStatus.Approved,
    approverUserUuid: input.userUuid,
    decidedAt: deps.clock.now(),
    updatedBy: input.updatedBy ?? null,
  });
}

export async function rejectPayment(
  input: { tenantId: bigint; userUuid: string; paymentUuid: string; rejectionReason?: string | null; updatedBy?: bigint | null },
  deps: { repository: IBankingRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract; clock: IClock },
): Promise<Payment> {
  await requirePaymentPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PAYMENT_PERMISSIONS.approve,
  );
  const payment = await deps.repository.findPaymentByUuid(input.tenantId, input.paymentUuid);
  if (!payment) {
    throw new PaymentNotFoundError(input.paymentUuid);
  }
  if (payment.status !== PaymentStatus.PendingApproval) {
    throw new InvalidPaymentStatusTransitionError(payment.status, PaymentStatus.Rejected);
  }
  if (payment.initiatorUserUuid === input.userUuid) {
    throw new PaymentSelfApprovalError(input.userUuid);
  }
  return deps.repository.updatePayment(input.tenantId, payment.uuid, {
    status: PaymentStatus.Rejected,
    approverUserUuid: input.userUuid,
    rejectionReason: input.rejectionReason?.trim() || null,
    decidedAt: deps.clock.now(),
    updatedBy: input.updatedBy ?? null,
  });
}

/**
 * Posts a Payment Voucher (PAY-001, PAY-003, ADR-026):
 * - requires `APPROVED` if `requiresApproval === true`; otherwise allows direct post from `DRAFT`;
 * - re-checks Bank Account is Active and has sufficient balance unless `allowOverdraft`;
 * - generates balanced Journal Entry: Debit Counter Account (AP/Expense), Credit Bank Account GL.
 */
export async function postPayment(
  input: { tenantId: bigint; userUuid: string; paymentUuid: string; updatedBy?: bigint | null },
  deps: {
    repository: IBankingRepository;
    authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
    accountingValidation: IAccountingBankAccountValidationContract;
    accountingJournalPosting: IAccountingJournalPostingContract;
    clock: IClock;
  },
): Promise<Payment> {
  await requirePaymentPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PAYMENT_PERMISSIONS.post,
  );

  const payment = await deps.repository.findPaymentByUuid(input.tenantId, input.paymentUuid);
  if (!payment) {
    throw new PaymentNotFoundError(input.paymentUuid);
  }
  if (payment.status === PaymentStatus.Draft && payment.requiresApproval) {
    throw new PaymentApprovalRequiredError(payment.paymentNumber);
  }
  if (payment.status !== PaymentStatus.Approved && payment.status !== PaymentStatus.Draft) {
    throw new InvalidPaymentStatusTransitionError(payment.status, PaymentStatus.Posted);
  }

  const bankAccount = await deps.repository.findBankAccountById(input.tenantId, payment.bankAccountId);
  if (!bankAccount) {
    throw new BankAccountNotFoundError(payment.bankAccountId.toString());
  }
  if (bankAccount.status !== BankAccountStatus.Active) {
    throw new PaymentBankAccountNotActiveError(bankAccount.uuid, bankAccount.status);
  }

  const bankFacts = await deps.accountingValidation.getAccountFacts({
    tenantId: input.tenantId,
    companyUuid: bankAccount.companyUuid,
    accountUuid: bankAccount.accountUuid,
  });
  if (!payment.allowOverdraft && bankFacts && toScaled(bankFacts.currentBalance) < toScaled(payment.amount)) {
    throw new PaymentInsufficientBalanceError(bankFacts.currentBalance, payment.amount);
  }

  const posting = await deps.accountingJournalPosting.createAndPostJournalEntry({
    tenantId: input.tenantId,
    companyUuid: payment.companyUuid,
    postingDate: payment.paymentDate,
    narration: `Payment ${payment.paymentNumber} (${payment.recipientType}) from ${bankAccount.accountName}`,
    lines: [
      { accountUuid: payment.counterAccountUuid, debitAmount: payment.amount, creditAmount: "0" },
      { accountUuid: bankAccount.accountUuid, debitAmount: "0", creditAmount: payment.amount },
    ],
    createdBy: input.updatedBy ?? null,
  });
  if (!posting.ok) {
    throw new PaymentPostingFailedError(posting.reason);
  }

  return deps.repository.updatePayment(input.tenantId, payment.uuid, {
    status: PaymentStatus.Posted,
    journalEntryUuid: posting.journalEntryUuid,
    postedAt: deps.clock.now(),
    updatedBy: input.updatedBy ?? null,
  });
}
