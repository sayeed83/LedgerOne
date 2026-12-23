// Published Accounting cross-module contract for Banking validation
// (00_BUSINESS_RULES.md Ch.61 BNK-001/BNK-002/§61.8, ADR-024 §2).
// Never exposes Accounting entities, internal IDs, or error classes.
import { AccountType } from "../domain/enums/account-type.enum";
import { CurrencyStatus } from "../domain/enums/currency-status.enum";
import { IAccountingRepository } from "../domain/interfaces/accounting-repository.interface";
import { ILedgerRepository } from "../domain/interfaces/ledger-repository.interface";

const MONEY_SCALE = 4;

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

export interface BankAccountGlFacts {
  companyMatches: boolean;
  accountType: "ASSET" | "LIABILITY" | "EQUITY" | "REVENUE" | "EXPENSE";
  status: string;
  isPostingAccount: boolean;
  currentBalance: string;
}

export interface IAccountingBankAccountValidationContract {
  getAccountFacts(input: {
    tenantId: bigint;
    companyUuid: string;
    accountUuid: string;
  }): Promise<BankAccountGlFacts | null>;
  isCurrencyActive(currencyUuid: string): Promise<boolean>;
}

export interface BankAccountValidationDeps {
  repository: IAccountingRepository;
  ledgerRepository: ILedgerRepository;
}

export async function getAccountFacts(
  input: { tenantId: bigint; companyUuid: string; accountUuid: string },
  deps: BankAccountValidationDeps,
): Promise<BankAccountGlFacts | null> {
  const account = await deps.repository.findAccountByUuid(input.tenantId, input.accountUuid);
  if (!account) {
    return null;
  }

  const companyMatches = account.companyUuid === input.companyUuid;
  let currentBalance = "0.0000";

  if (companyMatches) {
    const totals = await deps.ledgerRepository.sumLedgerEntriesBefore(
      input.tenantId,
      account.id,
      input.companyUuid,
    );
    const debit = toScaled(totals.totalDebit);
    const credit = toScaled(totals.totalCredit);
    // Debit-normal balance for Asset/Expense; Credit-normal otherwise (DBL-003).
    const net =
      account.accountType === AccountType.Asset || account.accountType === AccountType.Expense
        ? debit - credit
        : credit - debit;
    currentBalance = formatMoney(net);
  }

  return {
    companyMatches,
    accountType: account.accountType,
    status: account.status,
    isPostingAccount: account.isPostingAccount,
    currentBalance,
  };
}

export async function isCurrencyActive(
  currencyUuid: string,
  deps: Pick<BankAccountValidationDeps, "repository">,
): Promise<boolean> {
  const currency = await deps.repository.findCurrencyByUuid(currencyUuid);
  return currency !== null && currency.status === CurrencyStatus.Active;
}
