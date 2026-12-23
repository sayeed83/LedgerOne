import type { IAccountingJournalPostingContract } from "../../accounting/module.manifest";
import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { Cheque } from "../domain/entities/cheque.entity";
import { ChequeDirection } from "../domain/enums/cheque-direction.enum";
import { ChequeStatus } from "../domain/enums/cheque-status.enum";
import { PaymentStatus } from "../domain/enums/payment-status.enum";
import { ReceiptStatus } from "../domain/enums/receipt-status.enum";
import {
  BankAccountNotFoundError,
  ChequeAlreadyExistsError,
  ChequeNotFoundError,
  ChequeReferenceError,
  ChequeReversalFailedError,
  InvalidChequeStatusTransitionError,
  PaymentNotFoundError,
  ReceiptNotFoundError,
} from "../domain/errors/banking.errors";
import { IBankingRepository } from "../domain/interfaces/banking-repository.interface";
import { IClock } from "../domain/interfaces/clock.interface";
import { CHEQUE_PERMISSIONS, requireChequePermission } from "./cheque-authorization";

function toUtcMidnight(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

/**
 * Registers a Cheque linked 1:1 to either a Receipt (INCOMING) or Payment (OUTGOING)
 * (`CHQ-001`, Ch.65.8 unique chequeNumber per Bank Account, ADR-028).
 */
export async function createCheque(
  input: {
    tenantId: bigint;
    userUuid: string;
    receiptUuid?: string | null;
    paymentUuid?: string | null;
    chequeNumber: string;
    issueDate: Date;
    expectedClearDate?: Date | null;
    notes?: string | null;
    createdBy?: bigint | null;
  },
  deps: { repository: IBankingRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<Cheque> {
  await requireChequePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    CHEQUE_PERMISSIONS.create,
  );

  const chequeNumber = input.chequeNumber.trim();
  if (!chequeNumber) {
    throw new ChequeReferenceError("Cheque number is required.");
  }

  const hasReceipt = Boolean(input.receiptUuid);
  const hasPayment = Boolean(input.paymentUuid);
  if (hasReceipt === hasPayment) {
    throw new ChequeReferenceError("A Cheque must reference exactly one Receipt or one Payment (CHQ-001).");
  }

  let companyUuid: string;
  let bankAccountId: bigint;
  let receiptId: bigint | null = null;
  let paymentId: bigint | null = null;
  let direction: ChequeDirection;
  let amount: string;

  if (input.receiptUuid) {
    const receipt = await deps.repository.findReceiptByUuid(input.tenantId, input.receiptUuid);
    if (!receipt) {
      throw new ReceiptNotFoundError(input.receiptUuid);
    }
    const existingLink = await deps.repository.findChequeByReceiptId(input.tenantId, receipt.id);
    if (existingLink) {
      throw new ChequeReferenceError(`Receipt '${receipt.receiptNumber}' is already linked to a Cheque.`);
    }
    companyUuid = receipt.companyUuid;
    bankAccountId = receipt.bankAccountId;
    receiptId = receipt.id;
    direction = ChequeDirection.Incoming;
    amount = receipt.amount;
  } else {
    const payment = await deps.repository.findPaymentByUuid(input.tenantId, input.paymentUuid!);
    if (!payment) {
      throw new PaymentNotFoundError(input.paymentUuid!);
    }
    const existingLink = await deps.repository.findChequeByPaymentId(input.tenantId, payment.id);
    if (existingLink) {
      throw new ChequeReferenceError(`Payment '${payment.paymentNumber}' is already linked to a Cheque.`);
    }
    companyUuid = payment.companyUuid;
    bankAccountId = payment.bankAccountId;
    paymentId = payment.id;
    direction = ChequeDirection.Outgoing;
    amount = payment.amount;
  }

  const bankAccount = await deps.repository.findBankAccountById(input.tenantId, bankAccountId);
  const duplicate = await deps.repository.findChequeByNumber(input.tenantId, bankAccountId, chequeNumber);
  if (duplicate) {
    throw new ChequeAlreadyExistsError(bankAccount?.uuid ?? bankAccountId.toString(), chequeNumber);
  }

  return deps.repository.createCheque(input.tenantId, {
    companyUuid,
    bankAccountId,
    receiptId,
    paymentId,
    chequeNumber,
    direction,
    issueDate: toUtcMidnight(input.issueDate),
    expectedClearDate: input.expectedClearDate ? toUtcMidnight(input.expectedClearDate) : null,
    amount,
    notes: input.notes?.trim() || null,
    createdBy: input.createdBy ?? null,
  });
}

export async function getCheque(
  input: { tenantId: bigint; userUuid: string; chequeUuid: string },
  deps: { repository: IBankingRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<Cheque> {
  await requireChequePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    CHEQUE_PERMISSIONS.view,
  );
  const cheque = await deps.repository.findChequeByUuid(input.tenantId, input.chequeUuid);
  if (!cheque) {
    throw new ChequeNotFoundError(input.chequeUuid);
  }
  return cheque;
}

export async function listChequesByCompany(
  input: { tenantId: bigint; userUuid: string; companyUuid: string },
  deps: { repository: IBankingRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<Cheque[]> {
  await requireChequePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    CHEQUE_PERMISSIONS.view,
  );
  return deps.repository.listChequesByCompany(input.tenantId, input.companyUuid);
}

export async function clearCheque(
  input: { tenantId: bigint; userUuid: string; chequeUuid: string; updatedBy?: bigint | null },
  deps: { repository: IBankingRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract; clock: IClock },
): Promise<Cheque> {
  await requireChequePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    CHEQUE_PERMISSIONS.clear,
  );
  const cheque = await deps.repository.findChequeByUuid(input.tenantId, input.chequeUuid);
  if (!cheque) {
    throw new ChequeNotFoundError(input.chequeUuid);
  }
  if (cheque.status !== ChequeStatus.Issued) {
    throw new InvalidChequeStatusTransitionError(cheque.status, ChequeStatus.Cleared);
  }
  return deps.repository.updateCheque(input.tenantId, cheque.uuid, {
    status: ChequeStatus.Cleared,
    clearedAt: deps.clock.now(),
    updatedBy: input.updatedBy ?? null,
  });
}

async function reverseCheque(
  cheque: Cheque,
  targetStatus: ChequeStatus.Bounced | ChequeStatus.Cancelled,
  reason: string | null | undefined,
  updatedBy: bigint | null | undefined,
  deps: {
    repository: IBankingRepository;
    accountingJournalPosting: IAccountingJournalPostingContract;
    clock: IClock;
  },
): Promise<Cheque> {
  if (cheque.status !== ChequeStatus.Issued) {
    throw new InvalidChequeStatusTransitionError(cheque.status, targetStatus);
  }

  const bankAccount = await deps.repository.findBankAccountById(cheque.tenantId, cheque.bankAccountId);
  if (!bankAccount) {
    throw new BankAccountNotFoundError(cheque.bankAccountId.toString());
  }

  let reversalJournalEntryUuid: string | null = null;
  const now = deps.clock.now();

  if (cheque.receiptId) {
    const receipt = await deps.repository.findReceiptById(cheque.tenantId, cheque.receiptId);
    if (receipt && receipt.status === ReceiptStatus.Posted) {
      // Incoming cheque bounced/cancelled: Debit AR/Counter, Credit Bank GL (CHQ-002/003, Ex.65.11).
      const reversal = await deps.accountingJournalPosting.createAndPostJournalEntry({
        tenantId: cheque.tenantId,
        companyUuid: cheque.companyUuid,
        postingDate: toUtcMidnight(now),
        narration: `Cheque ${cheque.chequeNumber} ${targetStatus}: reversal of Receipt ${receipt.receiptNumber}`,
        lines: [
          { accountUuid: receipt.counterAccountUuid, debitAmount: cheque.amount, creditAmount: "0" },
          { accountUuid: bankAccount.accountUuid, debitAmount: "0", creditAmount: cheque.amount },
        ],
        createdBy: updatedBy ?? null,
      });
      if (!reversal.ok) {
        throw new ChequeReversalFailedError(reversal.reason);
      }
      reversalJournalEntryUuid = reversal.journalEntryUuid;
    }
  } else if (cheque.paymentId) {
    const payment = await deps.repository.findPaymentById(cheque.tenantId, cheque.paymentId);
    if (payment && payment.status === PaymentStatus.Posted) {
      // Outgoing cheque bounced/cancelled: Debit Bank GL, Credit AP/Counter (CHQ-002/003).
      const reversal = await deps.accountingJournalPosting.createAndPostJournalEntry({
        tenantId: cheque.tenantId,
        companyUuid: cheque.companyUuid,
        postingDate: toUtcMidnight(now),
        narration: `Cheque ${cheque.chequeNumber} ${targetStatus}: reversal of Payment ${payment.paymentNumber}`,
        lines: [
          { accountUuid: bankAccount.accountUuid, debitAmount: cheque.amount, creditAmount: "0" },
          { accountUuid: payment.counterAccountUuid, debitAmount: "0", creditAmount: cheque.amount },
        ],
        createdBy: updatedBy ?? null,
      });
      if (!reversal.ok) {
        throw new ChequeReversalFailedError(reversal.reason);
      }
      reversalJournalEntryUuid = reversal.journalEntryUuid;
    }
  }

  return deps.repository.updateCheque(cheque.tenantId, cheque.uuid, {
    status: targetStatus,
    bouncedAt: targetStatus === ChequeStatus.Bounced ? now : null,
    cancelledAt: targetStatus === ChequeStatus.Cancelled ? now : null,
    reversalJournalEntryUuid,
    reason: reason?.trim() || null,
    updatedBy: updatedBy ?? null,
  });
}

export async function bounceCheque(
  input: { tenantId: bigint; userUuid: string; chequeUuid: string; reason?: string | null; updatedBy?: bigint | null },
  deps: {
    repository: IBankingRepository;
    authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
    accountingJournalPosting: IAccountingJournalPostingContract;
    clock: IClock;
  },
): Promise<Cheque> {
  await requireChequePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    CHEQUE_PERMISSIONS.bounce,
  );
  const cheque = await deps.repository.findChequeByUuid(input.tenantId, input.chequeUuid);
  if (!cheque) {
    throw new ChequeNotFoundError(input.chequeUuid);
  }
  return reverseCheque(cheque, ChequeStatus.Bounced, input.reason, input.updatedBy, deps);
}

export async function cancelCheque(
  input: { tenantId: bigint; userUuid: string; chequeUuid: string; reason?: string | null; updatedBy?: bigint | null },
  deps: {
    repository: IBankingRepository;
    authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
    accountingJournalPosting: IAccountingJournalPostingContract;
    clock: IClock;
  },
): Promise<Cheque> {
  await requireChequePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    CHEQUE_PERMISSIONS.cancel,
  );
  const cheque = await deps.repository.findChequeByUuid(input.tenantId, input.chequeUuid);
  if (!cheque) {
    throw new ChequeNotFoundError(input.chequeUuid);
  }
  return reverseCheque(cheque, ChequeStatus.Cancelled, input.reason, input.updatedBy, deps);
}
