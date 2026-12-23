import type {
  IAccountingBankAccountValidationContract,
  IAccountingJournalPostingContract,
} from "../../accounting/module.manifest";
import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { BankReconciliation } from "../domain/entities/bank-reconciliation.entity";
import { CreateBankReconciliationLineProps } from "../domain/entities/bank-reconciliation-line.entity";
import { BankReconciliationLineType } from "../domain/enums/bank-reconciliation-line-type.enum";
import { BankReconciliationStatus } from "../domain/enums/bank-reconciliation-status.enum";
import {
  BankAccountNotFoundError,
  BankReconciliationAdjustmentFailedError,
  BankReconciliationLineNotFoundError,
  BankReconciliationNotBalancedError,
  BankReconciliationNotFoundError,
  BankReconciliationSelfApprovalError,
  BankReconciliationValidationError,
  InvalidBankReconciliationStatusTransitionError,
} from "../domain/errors/banking.errors";
import { IBankingRepository } from "../domain/interfaces/banking-repository.interface";
import { IClock } from "../domain/interfaces/clock.interface";
import { ITransactionRunner } from "../domain/interfaces/transaction-runner.interface";
import { RECONCILIATION_PERMISSIONS, requireReconciliationPermission } from "./bank-reconciliation-authorization";

const MONEY_SCALE = 4;
const SIGNED_DECIMAL = /^-?\d+(\.\d+)?$/;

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

const ADJUSTMENT_TYPES = new Set<BankReconciliationLineType>([
  BankReconciliationLineType.BankFee,
  BankReconciliationLineType.Interest,
  BankReconciliationLineType.Adjustment,
]);

export interface ReconciliationLineInput {
  lineType: BankReconciliationLineType;
  referenceUuid?: string | null;
  description: string;
  amount: string;
  isCleared?: boolean;
  journalEntryUuid?: string | null;
}

/**
 * Starts a Bank Reconciliation against a statement ending balance (REC-001, ADR-027).
 * Captures the Bank Account's current GL balance as the starting `systemBalance`.
 */
export async function createReconciliation(
  input: {
    tenantId: bigint;
    userUuid: string;
    bankAccountUuid: string;
    fiscalPeriodUuid?: string | null;
    statementDate: Date;
    statementEndingBalance: string;
    notes?: string | null;
    createdBy?: bigint | null;
  },
  deps: {
    repository: IBankingRepository;
    authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
    accountingValidation: IAccountingBankAccountValidationContract;
  },
): Promise<BankReconciliation> {
  await requireReconciliationPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    RECONCILIATION_PERMISSIONS.create,
  );

  if (!SIGNED_DECIMAL.test(input.statementEndingBalance)) {
    throw new BankReconciliationValidationError("Statement ending balance must be a valid decimal number.");
  }

  const bankAccount = await deps.repository.findBankAccountByUuid(input.tenantId, input.bankAccountUuid);
  if (!bankAccount) {
    throw new BankAccountNotFoundError(input.bankAccountUuid);
  }

  const glFacts = await deps.accountingValidation.getAccountFacts({
    tenantId: input.tenantId,
    companyUuid: bankAccount.companyUuid,
    accountUuid: bankAccount.accountUuid,
  });
  const systemBalanceScaled = glFacts ? toScaled(glFacts.currentBalance) : 0n;
  const statementScaled = toScaled(input.statementEndingBalance);
  const diffScaled = systemBalanceScaled - statementScaled;

  return deps.repository.createReconciliation(input.tenantId, {
    companyUuid: bankAccount.companyUuid,
    bankAccountId: bankAccount.id,
    fiscalPeriodUuid: input.fiscalPeriodUuid ?? null,
    statementDate: toUtcMidnight(input.statementDate),
    statementEndingBalance: formatMoney(statementScaled),
    systemBalance: formatMoney(systemBalanceScaled),
    adjustedSystemBalance: formatMoney(systemBalanceScaled),
    timingDifferenceTotal: "0.0000",
    differenceAmount: formatMoney(diffScaled),
    preparedByUserUuid: input.userUuid,
    notes: input.notes?.trim() || null,
    createdBy: input.createdBy ?? null,
  });
}

export async function getReconciliation(
  input: { tenantId: bigint; userUuid: string; reconciliationUuid: string },
  deps: { repository: IBankingRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<BankReconciliation> {
  await requireReconciliationPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    RECONCILIATION_PERMISSIONS.view,
  );
  const rec = await deps.repository.findReconciliationByUuid(input.tenantId, input.reconciliationUuid);
  if (!rec) {
    throw new BankReconciliationNotFoundError(input.reconciliationUuid);
  }
  return rec;
}

export async function listReconciliationsByCompany(
  input: { tenantId: bigint; userUuid: string; companyUuid: string },
  deps: { repository: IBankingRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<BankReconciliation[]> {
  await requireReconciliationPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    RECONCILIATION_PERMISSIONS.view,
  );
  return deps.repository.listReconciliationsByCompany(input.tenantId, input.companyUuid);
}

/**
 * Matches reconciliation lines and recomputes balances (REC-002, Ch.64.8):
 * - `adjustedSystemBalance = systemBalance + sum(unposted adjustments)`;
 * - `timingDifferenceTotal = sum(TIMING_DIFFERENCE)`;
 * - `differenceAmount = (adjustedSystemBalance - timingDifferenceTotal) - statementEndingBalance`.
 * Automatically transitions `IN_PROGRESS -> MATCHED` when `differenceAmount === 0.0000`.
 */
export async function matchReconciliation(
  input: {
    tenantId: bigint;
    userUuid: string;
    reconciliationUuid: string;
    lines: ReconciliationLineInput[];
    updatedBy?: bigint | null;
  },
  deps: {
    repository: IBankingRepository;
    authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
    accountingValidation: IAccountingBankAccountValidationContract;
    clock: IClock;
  },
): Promise<BankReconciliation> {
  await requireReconciliationPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    RECONCILIATION_PERMISSIONS.match,
  );

  const rec = await deps.repository.findReconciliationByUuid(input.tenantId, input.reconciliationUuid);
  if (!rec) {
    throw new BankReconciliationNotFoundError(input.reconciliationUuid);
  }
  if (rec.status === BankReconciliationStatus.Completed) {
    throw new InvalidBankReconciliationStatusTransitionError(rec.status, BankReconciliationStatus.Matched);
  }

  const bankAccount = await deps.repository.findBankAccountById(input.tenantId, rec.bankAccountId);
  const glFacts = bankAccount
    ? await deps.accountingValidation.getAccountFacts({
        tenantId: input.tenantId,
        companyUuid: bankAccount.companyUuid,
        accountUuid: bankAccount.accountUuid,
      })
    : null;
  const systemBalanceScaled = glFacts ? toScaled(glFacts.currentBalance) : toScaled(rec.systemBalance);

  let adjustmentsScaled = 0n;
  let timingScaled = 0n;
  const preparedLines: CreateBankReconciliationLineProps[] = [];

  for (const line of input.lines) {
    if (!line.description.trim()) {
      throw new BankReconciliationValidationError("Each reconciliation line requires a description.");
    }
    if (!SIGNED_DECIMAL.test(line.amount)) {
      throw new BankReconciliationValidationError(`Invalid reconciliation line amount '${line.amount}'.`);
    }
    const amtScaled = toScaled(line.amount);
    if (ADJUSTMENT_TYPES.has(line.lineType) && !line.journalEntryUuid) {
      adjustmentsScaled += amtScaled;
    } else if (line.lineType === BankReconciliationLineType.TimingDifference) {
      timingScaled += amtScaled;
    }
    preparedLines.push({
      lineType: line.lineType,
      referenceUuid: line.referenceUuid ?? null,
      description: line.description.trim(),
      amount: formatMoney(amtScaled),
      isCleared: line.isCleared ?? false,
      journalEntryUuid: line.journalEntryUuid ?? null,
      createdBy: input.updatedBy ?? null,
    });
  }

  const adjustedScaled = systemBalanceScaled + adjustmentsScaled;
  const statementScaled = toScaled(rec.statementEndingBalance);
  const diffScaled = adjustedScaled - timingScaled - statementScaled;
  const nextStatus = diffScaled === 0n ? BankReconciliationStatus.Matched : BankReconciliationStatus.InProgress;

  return deps.repository.updateReconciliation(
    input.tenantId,
    rec.uuid,
    {
      status: nextStatus,
      systemBalance: formatMoney(systemBalanceScaled),
      adjustedSystemBalance: formatMoney(adjustedScaled),
      timingDifferenceTotal: formatMoney(timingScaled),
      differenceAmount: formatMoney(diffScaled),
      matchedAt: nextStatus === BankReconciliationStatus.Matched ? deps.clock.now() : null,
      updatedBy: input.updatedBy ?? null,
    },
    preparedLines,
  );
}

/**
 * Posts an adjusting Journal Entry for a BANK_FEE, INTEREST, or ADJUSTMENT line
 * (Example 64.11: `$150` bank fee -> Debit Bank Fee Expense, Credit Bank Account GL).
 */
export async function postReconciliationAdjustment(
  input: {
    tenantId: bigint;
    userUuid: string;
    reconciliationUuid: string;
    lineUuid: string;
    counterAccountUuid: string;
    updatedBy?: bigint | null;
  },
  deps: {
    repository: IBankingRepository;
    authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
    accountingJournalPosting: IAccountingJournalPostingContract;
  },
): Promise<BankReconciliation> {
  await requireReconciliationPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    RECONCILIATION_PERMISSIONS.match,
  );

  const rec = await deps.repository.findReconciliationByUuid(input.tenantId, input.reconciliationUuid);
  if (!rec) {
    throw new BankReconciliationNotFoundError(input.reconciliationUuid);
  }
  if (rec.status === BankReconciliationStatus.Completed) {
    throw new InvalidBankReconciliationStatusTransitionError(rec.status, BankReconciliationStatus.InProgress);
  }

  const line = rec.lines.find((l) => l.uuid === input.lineUuid);
  if (!line) {
    throw new BankReconciliationLineNotFoundError(input.lineUuid);
  }
  if (!ADJUSTMENT_TYPES.has(line.lineType)) {
    throw new BankReconciliationValidationError("Only BANK_FEE, INTEREST, or ADJUSTMENT lines can post adjusting entries.");
  }
  if (line.journalEntryUuid) {
    throw new BankReconciliationValidationError("Adjusting Journal Entry has already been posted for this line.");
  }

  const bankAccount = await deps.repository.findBankAccountById(input.tenantId, rec.bankAccountId);
  if (!bankAccount) {
    throw new BankAccountNotFoundError(rec.bankAccountId.toString());
  }

  const amtScaled = toScaled(line.amount);
  const absAmount = formatMoney(amtScaled < 0n ? -amtScaled : amtScaled);
  if (amtScaled === 0n) {
    throw new BankReconciliationValidationError("Adjusting entry amount must be non-zero.");
  }

  const journalLines =
    amtScaled < 0n
      ? [
          { accountUuid: input.counterAccountUuid, debitAmount: absAmount, creditAmount: "0" },
          { accountUuid: bankAccount.accountUuid, debitAmount: "0", creditAmount: absAmount },
        ]
      : [
          { accountUuid: bankAccount.accountUuid, debitAmount: absAmount, creditAmount: "0" },
          { accountUuid: input.counterAccountUuid, debitAmount: "0", creditAmount: absAmount },
        ];

  const posting = await deps.accountingJournalPosting.createAndPostJournalEntry({
    tenantId: input.tenantId,
    companyUuid: rec.companyUuid,
    postingDate: rec.statementDate,
    narration: `Bank Reconciliation adjustment (${line.lineType}): ${line.description}`,
    lines: journalLines,
    createdBy: input.updatedBy ?? null,
  });
  if (!posting.ok) {
    throw new BankReconciliationAdjustmentFailedError(posting.reason);
  }

  await deps.repository.setReconciliationLineJournalEntry(input.tenantId, line.uuid, posting.journalEntryUuid);
  return (await deps.repository.findReconciliationByUuid(input.tenantId, rec.uuid)) as BankReconciliation;
}

/**
 * Approves and finalizes a Matched Bank Reconciliation (REC-003, §64.13, ADR-027):
 * - requires `status === MATCHED` and `differenceAmount === 0.0000`;
 * - requires `approvedByUserUuid !== preparedByUserUuid` (segregation of duties);
 * - stamps `reconciledAt` on matched `RECEIPT`/`PAYMENT` records atomically.
 */
export async function completeReconciliation(
  input: { tenantId: bigint; userUuid: string; reconciliationUuid: string; updatedBy?: bigint | null },
  deps: {
    repository: IBankingRepository;
    transactionRunner: ITransactionRunner;
    authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
    clock: IClock;
  },
): Promise<BankReconciliation> {
  await requireReconciliationPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    RECONCILIATION_PERMISSIONS.complete,
  );

  const rec = await deps.repository.findReconciliationByUuid(input.tenantId, input.reconciliationUuid);
  if (!rec) {
    throw new BankReconciliationNotFoundError(input.reconciliationUuid);
  }
  if (rec.status !== BankReconciliationStatus.Matched) {
    throw new InvalidBankReconciliationStatusTransitionError(rec.status, BankReconciliationStatus.Completed);
  }
  if (toScaled(rec.differenceAmount) !== 0n) {
    throw new BankReconciliationNotBalancedError(rec.differenceAmount);
  }
  if (rec.preparedByUserUuid === input.userUuid) {
    throw new BankReconciliationSelfApprovalError(input.userUuid);
  }

  const now = deps.clock.now();
  return deps.transactionRunner.run(async (tx) => {
    for (const line of rec.lines) {
      if (!line.referenceUuid || !line.isCleared) continue;
      if (line.lineType === BankReconciliationLineType.Receipt) {
        await deps.repository.markReceiptReconciled(input.tenantId, line.referenceUuid, now, tx);
      } else if (line.lineType === BankReconciliationLineType.Payment) {
        await deps.repository.markPaymentReconciled(input.tenantId, line.referenceUuid, now, tx);
      }
    }
    return deps.repository.updateReconciliation(
      input.tenantId,
      rec.uuid,
      {
        status: BankReconciliationStatus.Completed,
        approvedByUserUuid: input.userUuid,
        completedAt: now,
        updatedBy: input.updatedBy ?? null,
      },
      undefined,
      tx,
    );
  });
}
