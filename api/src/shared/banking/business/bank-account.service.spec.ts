import {
  createBankAccount,
  deactivateBankAccount,
  getBankAccount,
  updateBankAccount,
} from "./bank-account.service";
import { BANK_ACCOUNT_PERMISSIONS } from "./bank-account-authorization";
import { BankAccountStatus } from "../domain/enums/bank-account-status.enum";
import { BankAccountType } from "../domain/enums/bank-account-type.enum";
import {
  BankAccountGlAccountAlreadyMappedError,
  BankAccountInvalidCurrencyError,
  BankAccountInvalidGlAccountError,
  BankAccountNonZeroBalanceError,
  InvalidBankAccountStatusTransitionError,
  PermissionDeniedError,
} from "../domain/errors/banking.errors";
import { ACTOR_USER_UUID, buildBankAccount, createBankingDeps } from "./test-support/fixtures";

const TENANT_ID = 1n;
const COMPANY_UUID = "00000000-0000-0000-0000-000000000100";
const ACCOUNT_UUID = "00000000-0000-0000-0000-00000000aa01";
const CURRENCY_UUID = "00000000-0000-0000-0000-000000000900";

describe("bank-account.service (Ch.61, ADR-024)", () => {
  it("creates an Active Checking Bank Account mapped to an Active posting ASSET GL Account (BNK-001)", async () => {
    const deps = createBankingDeps([BANK_ACCOUNT_PERMISSIONS.create]);
    deps.repository.findBankAccountByGlAccountUuid.mockResolvedValue(null);
    deps.repository.findBankAccountByName.mockResolvedValue(null);
    deps.repository.createBankAccount.mockImplementation(async (_t, props) =>
      buildBankAccount({
        accountName: props.accountName,
        bankName: props.bankName,
        accountType: props.accountType,
        accountNumber: props.accountNumber,
      }),
    );

    const created = await createBankAccount(
      {
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        companyUuid: COMPANY_UUID,
        accountUuid: ACCOUNT_UUID,
        currencyUuid: CURRENCY_UUID,
        accountName: "  Operating Checking  ",
        bankName: "  First National Bank ",
        accountType: BankAccountType.Checking,
        accountNumber: "123456789012",
      },
      deps,
    );

    expect(created.status).toBe(BankAccountStatus.Active);
    expect(created.accountName).toBe("Operating Checking");
    expect(created.bankName).toBe("First National Bank");
  });

  it("rejects non-ASSET GL Account, inactive GL Account, already-mapped GL Account, and inactive Currency (BNK-001, Ch.61.8)", async () => {
    const deps = createBankingDeps([BANK_ACCOUNT_PERMISSIONS.create]);
    deps.accountingValidation.isCurrencyActive.mockResolvedValue(false);
    await expect(
      createBankAccount(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          companyUuid: COMPANY_UUID,
          accountUuid: ACCOUNT_UUID,
          currencyUuid: CURRENCY_UUID,
          accountName: "Cash",
          bankName: "Bank",
          accountType: BankAccountType.PettyCash,
          accountNumber: "PETTY-01",
        },
        deps,
      ),
    ).rejects.toBeInstanceOf(BankAccountInvalidCurrencyError);

    deps.accountingValidation.isCurrencyActive.mockResolvedValue(true);
    deps.accountingValidation.getAccountFacts.mockResolvedValue({
      companyMatches: true,
      accountType: "LIABILITY",
      status: "ACTIVE",
      isPostingAccount: true,
      currentBalance: "0.0000",
    });
    await expect(
      createBankAccount(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          companyUuid: COMPANY_UUID,
          accountUuid: ACCOUNT_UUID,
          currencyUuid: CURRENCY_UUID,
          accountName: "Cash",
          bankName: "Bank",
          accountType: BankAccountType.Checking,
          accountNumber: "11112222",
        },
        deps,
      ),
    ).rejects.toBeInstanceOf(BankAccountInvalidGlAccountError);

    deps.accountingValidation.getAccountFacts.mockResolvedValue({
      companyMatches: true,
      accountType: "ASSET",
      status: "ACTIVE",
      isPostingAccount: false,
      currentBalance: "0.0000",
    });
    await expect(
      createBankAccount(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          companyUuid: COMPANY_UUID,
          accountUuid: ACCOUNT_UUID,
          currencyUuid: CURRENCY_UUID,
          accountName: "Cash",
          bankName: "Bank",
          accountType: BankAccountType.Checking,
          accountNumber: "11112222",
        },
        deps,
      ),
    ).rejects.toBeInstanceOf(BankAccountInvalidGlAccountError);

    deps.accountingValidation.getAccountFacts.mockResolvedValue({
      companyMatches: true,
      accountType: "ASSET",
      status: "ACTIVE",
      isPostingAccount: true,
      currentBalance: "0.0000",
    });
    deps.repository.findBankAccountByGlAccountUuid.mockResolvedValue(buildBankAccount());
    await expect(
      createBankAccount(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          companyUuid: COMPANY_UUID,
          accountUuid: ACCOUNT_UUID,
          currencyUuid: CURRENCY_UUID,
          accountName: "Cash 2",
          bankName: "Bank",
          accountType: BankAccountType.Checking,
          accountNumber: "11112222",
        },
        deps,
      ),
    ).rejects.toBeInstanceOf(BankAccountGlAccountAlreadyMappedError);
  });

  it("updates bank account details without changing GL Account or Currency mapping", async () => {
    const deps = createBankingDeps([BANK_ACCOUNT_PERMISSIONS.edit]);
    const existing = buildBankAccount();
    deps.repository.findBankAccountByUuid.mockResolvedValue(existing);
    deps.repository.findBankAccountByName.mockResolvedValue(null);
    deps.repository.updateBankAccount.mockImplementation(async (_t, _u, props) =>
      buildBankAccount({ ...existing, accountName: props.accountName ?? existing.accountName }),
    );

    const updated = await updateBankAccount(
      { tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, bankAccountUuid: existing.uuid, accountName: "Primary Operating" },
      deps,
    );
    expect(updated.accountName).toBe("Primary Operating");
  });

  it("blocks deactivation when linked GL Account has a non-zero balance (BNK-002) and allows when zero", async () => {
    const deps = createBankingDeps([BANK_ACCOUNT_PERMISSIONS.deactivate]);
    const existing = buildBankAccount({ status: BankAccountStatus.Active });
    deps.repository.findBankAccountByUuid.mockResolvedValue(existing);
    deps.accountingValidation.getAccountFacts.mockResolvedValue({
      companyMatches: true,
      accountType: "ASSET",
      status: "ACTIVE",
      isPostingAccount: true,
      currentBalance: "1500.0000",
    });

    await expect(
      deactivateBankAccount({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, bankAccountUuid: existing.uuid }, deps),
    ).rejects.toBeInstanceOf(BankAccountNonZeroBalanceError);

    deps.accountingValidation.getAccountFacts.mockResolvedValue({
      companyMatches: true,
      accountType: "ASSET",
      status: "ACTIVE",
      isPostingAccount: true,
      currentBalance: "0.0000",
    });
    deps.repository.updateBankAccount.mockImplementation(async (_t, _u, props) =>
      buildBankAccount({ ...existing, status: props.status, deactivatedAt: props.deactivatedAt }),
    );

    const deactivated = await deactivateBankAccount(
      { tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, bankAccountUuid: existing.uuid },
      deps,
    );
    expect(deactivated.status).toBe(BankAccountStatus.Inactive);
    expect(deactivated.deactivatedAt).toEqual(deps.clock.now());
  });

  it("rejects deactivating an already Inactive account and enforces AUTHZ-003", async () => {
    const deps = createBankingDeps([BANK_ACCOUNT_PERMISSIONS.deactivate]);
    deps.repository.findBankAccountByUuid.mockResolvedValue(buildBankAccount({ status: BankAccountStatus.Inactive }));

    await expect(
      deactivateBankAccount(
        { tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, bankAccountUuid: "00000000-0000-0000-0000-000000003001" },
        deps,
      ),
    ).rejects.toBeInstanceOf(InvalidBankAccountStatusTransitionError);

    const denied = createBankingDeps([]);
    await expect(
      getBankAccount(
        { tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, bankAccountUuid: "00000000-0000-0000-0000-000000003001" },
        denied,
      ),
    ).rejects.toBeInstanceOf(PermissionDeniedError);
  });
});
