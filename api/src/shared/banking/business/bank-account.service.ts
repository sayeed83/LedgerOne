import type { IAccountingBankAccountValidationContract } from "../../accounting/module.manifest";
import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { BankAccount } from "../domain/entities/bank-account.entity";
import { BankAccountStatus } from "../domain/enums/bank-account-status.enum";
import { BankAccountType } from "../domain/enums/bank-account-type.enum";
import {
  BankAccountGlAccountAlreadyMappedError,
  BankAccountInvalidCurrencyError,
  BankAccountInvalidGlAccountError,
  BankAccountNameAlreadyExistsError,
  BankAccountNonZeroBalanceError,
  BankAccountNotFoundError,
  BankAccountValidationError,
  InvalidBankAccountStatusTransitionError,
} from "../domain/errors/banking.errors";
import { IBankingRepository } from "../domain/interfaces/banking-repository.interface";
import { IClock } from "../domain/interfaces/clock.interface";
import { BANK_ACCOUNT_PERMISSIONS, requireBankAccountPermission } from "./bank-account-authorization";

function requireNonEmpty(value: string, label: string): string {
  const trimmed = value.trim();
  if (!trimmed) {
    throw new BankAccountValidationError(`${label} is required.`);
  }
  return trimmed;
}

function isZeroBalance(balance: string): boolean {
  return /^-?0(\.0+)?$/.test(balance.trim());
}

export interface CreateBankAccountInput {
  tenantId: bigint;
  userUuid: string;
  companyUuid: string;
  accountUuid: string;
  currencyUuid: string;
  accountName: string;
  bankName: string;
  accountType: BankAccountType;
  accountNumber: string;
  routingCode?: string | null;
  branchName?: string | null;
  notes?: string | null;
  createdBy?: bigint | null;
}

/**
 * Creates a Bank or Cash Account (Ch.61, BNK-001, §61.8, ADR-024):
 * - validates Currency is Active (§61.8);
 * - validates GL Account exists, belongs to the same Company, is Active, posting, and type ASSET (BNK-001);
 * - enforces strict 1:1 mapping from GL Account to Bank Account (BNK-001).
 */
export async function createBankAccount(
  input: CreateBankAccountInput,
  deps: {
    repository: IBankingRepository;
    authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
    accountingValidation: IAccountingBankAccountValidationContract;
  },
): Promise<BankAccount> {
  await requireBankAccountPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    BANK_ACCOUNT_PERMISSIONS.create,
  );

  const accountName = requireNonEmpty(input.accountName, "Account name");
  const bankName = requireNonEmpty(input.bankName, "Bank name");
  const accountNumber = requireNonEmpty(input.accountNumber, "Account number");

  const currencyActive = await deps.accountingValidation.isCurrencyActive(input.currencyUuid);
  if (!currencyActive) {
    throw new BankAccountInvalidCurrencyError(input.currencyUuid);
  }

  const glFacts = await deps.accountingValidation.getAccountFacts({
    tenantId: input.tenantId,
    companyUuid: input.companyUuid,
    accountUuid: input.accountUuid,
  });
  if (!glFacts) {
    throw new BankAccountInvalidGlAccountError(`GL Account '${input.accountUuid}' was not found (BNK-001).`);
  }
  if (!glFacts.companyMatches) {
    throw new BankAccountInvalidGlAccountError(`GL Account '${input.accountUuid}' does not belong to this Company (BNK-001).`);
  }
  if (glFacts.accountType !== "ASSET") {
    throw new BankAccountInvalidGlAccountError(
      `Bank Account must map to an ASSET-type GL Account, got '${glFacts.accountType}' (BNK-001).`,
    );
  }
  if (glFacts.status !== "ACTIVE" || !glFacts.isPostingAccount) {
    throw new BankAccountInvalidGlAccountError(
      `GL Account '${input.accountUuid}' must be ACTIVE and a posting account (BNK-001).`,
    );
  }

  const existingGl = await deps.repository.findBankAccountByGlAccountUuid(input.tenantId, input.accountUuid);
  if (existingGl) {
    throw new BankAccountGlAccountAlreadyMappedError(input.accountUuid);
  }

  const existingName = await deps.repository.findBankAccountByName(input.tenantId, input.companyUuid, accountName);
  if (existingName) {
    throw new BankAccountNameAlreadyExistsError(input.companyUuid, accountName);
  }

  return deps.repository.createBankAccount(input.tenantId, {
    companyUuid: input.companyUuid,
    accountUuid: input.accountUuid,
    currencyUuid: input.currencyUuid,
    accountName,
    bankName,
    accountType: input.accountType,
    accountNumber,
    routingCode: input.routingCode?.trim() || null,
    branchName: input.branchName?.trim() || null,
    notes: input.notes?.trim() || null,
    createdBy: input.createdBy ?? null,
  });
}

export async function getBankAccount(
  input: { tenantId: bigint; userUuid: string; bankAccountUuid: string },
  deps: { repository: IBankingRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<BankAccount> {
  await requireBankAccountPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    BANK_ACCOUNT_PERMISSIONS.view,
  );
  const bankAccount = await deps.repository.findBankAccountByUuid(input.tenantId, input.bankAccountUuid);
  if (!bankAccount) {
    throw new BankAccountNotFoundError(input.bankAccountUuid);
  }
  return bankAccount;
}

export async function listBankAccountsByCompany(
  input: { tenantId: bigint; userUuid: string; companyUuid: string; status?: BankAccountStatus },
  deps: { repository: IBankingRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<BankAccount[]> {
  await requireBankAccountPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    BANK_ACCOUNT_PERMISSIONS.view,
  );
  return deps.repository.listBankAccountsByCompany(input.tenantId, input.companyUuid, input.status);
}

export interface UpdateBankAccountInput {
  tenantId: bigint;
  userUuid: string;
  bankAccountUuid: string;
  accountName?: string;
  bankName?: string;
  accountType?: BankAccountType;
  accountNumber?: string;
  routingCode?: string | null;
  branchName?: string | null;
  notes?: string | null;
  updatedBy?: bigint | null;
}

/** Updates Bank Account profile/details without changing its 1:1 GL Account or Currency mapping (BNK-001, §61.18). */
export async function updateBankAccount(
  input: UpdateBankAccountInput,
  deps: { repository: IBankingRepository; authorizationPermissionCheck: IAuthorizationPermissionCheckContract },
): Promise<BankAccount> {
  await requireBankAccountPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    BANK_ACCOUNT_PERMISSIONS.edit,
  );

  const existing = await deps.repository.findBankAccountByUuid(input.tenantId, input.bankAccountUuid);
  if (!existing) {
    throw new BankAccountNotFoundError(input.bankAccountUuid);
  }

  let accountName: string | undefined;
  if (input.accountName !== undefined) {
    accountName = requireNonEmpty(input.accountName, "Account name");
    if (accountName !== existing.accountName) {
      const conflict = await deps.repository.findBankAccountByName(input.tenantId, existing.companyUuid, accountName);
      if (conflict) {
        throw new BankAccountNameAlreadyExistsError(existing.companyUuid, accountName);
      }
    }
  }

  const bankName = input.bankName !== undefined ? requireNonEmpty(input.bankName, "Bank name") : undefined;
  const accountNumber =
    input.accountNumber !== undefined ? requireNonEmpty(input.accountNumber, "Account number") : undefined;

  return deps.repository.updateBankAccount(input.tenantId, existing.uuid, {
    accountName,
    bankName,
    accountType: input.accountType,
    accountNumber,
    routingCode: input.routingCode === undefined ? undefined : input.routingCode?.trim() || null,
    branchName: input.branchName === undefined ? undefined : input.branchName?.trim() || null,
    notes: input.notes === undefined ? undefined : input.notes?.trim() || null,
    updatedBy: input.updatedBy ?? null,
  });
}

/**
 * Deactivates an Active Bank Account (Ch.61.5, BNK-002):
 * - blocks deactivation when the mapped GL Account has a non-zero balance.
 */
export async function deactivateBankAccount(
  input: { tenantId: bigint; userUuid: string; bankAccountUuid: string; updatedBy?: bigint | null },
  deps: {
    repository: IBankingRepository;
    authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
    accountingValidation: IAccountingBankAccountValidationContract;
    clock: IClock;
  },
): Promise<BankAccount> {
  await requireBankAccountPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    BANK_ACCOUNT_PERMISSIONS.deactivate,
  );

  const existing = await deps.repository.findBankAccountByUuid(input.tenantId, input.bankAccountUuid);
  if (!existing) {
    throw new BankAccountNotFoundError(input.bankAccountUuid);
  }
  if (existing.status !== BankAccountStatus.Active) {
    throw new InvalidBankAccountStatusTransitionError(existing.status, BankAccountStatus.Inactive);
  }

  const glFacts = await deps.accountingValidation.getAccountFacts({
    tenantId: input.tenantId,
    companyUuid: existing.companyUuid,
    accountUuid: existing.accountUuid,
  });
  if (glFacts && !isZeroBalance(glFacts.currentBalance)) {
    throw new BankAccountNonZeroBalanceError(existing.uuid, glFacts.currentBalance);
  }

  return deps.repository.updateBankAccount(input.tenantId, existing.uuid, {
    status: BankAccountStatus.Inactive,
    deactivatedAt: deps.clock.now(),
    updatedBy: input.updatedBy ?? null,
  });
}
