import { getAccountFacts, isCurrencyActive } from "./bank-account-validation-contract.service";
import { AccountStatus } from "../domain/enums/account-status.enum";
import { AccountType } from "../domain/enums/account-type.enum";
import { CurrencyStatus } from "../domain/enums/currency-status.enum";
import {
  buildAccount,
  buildCurrency,
  createFakeAccountingRepository,
  createFakeLedgerRepository,
} from "./test-support/fixtures";

const TENANT_ID = 1n;

describe("bank-account-validation-contract.service (ADR-024 §2)", () => {
  it("returns GL account facts with computed debit-normal balance for Asset accounts", async () => {
    const repository = createFakeAccountingRepository();
    const ledgerRepository = createFakeLedgerRepository();
    const account = buildAccount({
      accountType: AccountType.Asset,
      status: AccountStatus.Active,
      isPostingAccount: true,
    });
    (repository.findAccountByUuid as jest.Mock).mockResolvedValue(account);
    (ledgerRepository.sumLedgerEntriesBefore as jest.Mock).mockResolvedValue({
      totalDebit: "2500.5000",
      totalCredit: "500.2500",
    });

    const facts = await getAccountFacts(
      { tenantId: TENANT_ID, companyUuid: account.companyUuid, accountUuid: account.uuid },
      { repository, ledgerRepository },
    );

    expect(facts).toEqual({
      companyMatches: true,
      accountType: "ASSET",
      status: "ACTIVE",
      isPostingAccount: true,
      currentBalance: "2000.2500",
    });
  });

  it("checks whether a Currency is Active (Ch.61.8)", async () => {
    const repository = createFakeAccountingRepository();
    (repository.findCurrencyByUuid as jest.Mock).mockResolvedValue(buildCurrency({ status: CurrencyStatus.Active }));
    expect(await isCurrencyActive("curr-1", { repository })).toBe(true);

    (repository.findCurrencyByUuid as jest.Mock).mockResolvedValue(buildCurrency({ status: CurrencyStatus.Inactive }));
    expect(await isCurrencyActive("curr-1", { repository })).toBe(false);
  });
});
