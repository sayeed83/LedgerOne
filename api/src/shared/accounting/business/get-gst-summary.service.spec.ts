import { getGstSummary } from "./get-gst-summary.service";
import { AccountNotFoundError, FiscalPeriodNotFoundError } from "../domain/errors/accounting.errors";
import { AccountType } from "../domain/enums/account-type.enum";
import {
  buildAccount,
  buildFiscalPeriod,
  createFakeAccountingRepository,
  createFakeLedgerRepository,
} from "./test-support/fixtures";

const TENANT_ID = 1n;
const COMPANY_UUID = "00000000-0000-0000-0000-000000000100";

describe("getGstSummary (Ch.66, GST-003, ADR-029)", () => {
  it("computes Net Tax Payable = Output Tax - Input Tax Credit strictly within the Fiscal Period", async () => {
    const repository = createFakeAccountingRepository();
    const ledgerRepository = createFakeLedgerRepository();
    const period = buildFiscalPeriod({
      companyUuid: COMPANY_UUID,
      startDate: new Date("2027-03-01T00:00:00.000Z"),
      endDate: new Date("2027-03-31T00:00:00.000Z"),
    });
    const taxPayable = buildAccount({
      id: 10n,
      uuid: "00000000-0000-0000-0000-00000000aa10",
      companyUuid: COMPANY_UUID,
      code: "2200",
      name: "GST Output Tax Payable",
      accountType: AccountType.Liability,
    });
    const taxInput = buildAccount({
      id: 11n,
      uuid: "00000000-0000-0000-0000-00000000aa11",
      companyUuid: COMPANY_UUID,
      code: "1300",
      name: "GST Input Tax Credit",
      accountType: AccountType.Asset,
    });

    (repository.findFiscalPeriodByUuid as jest.Mock).mockResolvedValue(period);
    (repository.findAccountByUuid as jest.Mock).mockImplementation(async (_t, uuid: string) =>
      uuid === taxPayable.uuid ? taxPayable : taxInput,
    );
    (ledgerRepository.sumLedgerEntriesByAccounts as jest.Mock).mockResolvedValue(
      new Map([
        [10n, { totalDebit: "0.4500", totalCredit: "6.4800" }], // Output net: 6.0300
        [11n, { totalDebit: "4.5000", totalCredit: "0.4500" }], // Input net: 4.0500
      ]),
    );

    const summary = await getGstSummary(
      {
        tenantId: TENANT_ID,
        companyUuid: COMPANY_UUID,
        fiscalPeriodUuid: period.uuid,
        taxPayableAccountUuid: taxPayable.uuid,
        taxInputAccountUuid: taxInput.uuid,
      },
      { repository, ledgerRepository },
    );

    expect(ledgerRepository.sumLedgerEntriesByAccounts).toHaveBeenCalledWith(
      TENANT_ID,
      COMPANY_UUID,
      [10n, 11n],
      period.startDate,
      period.endDate,
    );
    expect(summary.outputTax).toBe("6.0300");
    expect(summary.inputTaxCredit).toBe("4.0500");
    expect(summary.netTaxPayable).toBe("1.9800");
  });

  it("throws when Fiscal Period or Account does not belong to the Company", async () => {
    const repository = createFakeAccountingRepository();
    const ledgerRepository = createFakeLedgerRepository();
    (repository.findFiscalPeriodByUuid as jest.Mock).mockResolvedValue(null);

    await expect(
      getGstSummary(
        {
          tenantId: TENANT_ID,
          companyUuid: COMPANY_UUID,
          fiscalPeriodUuid: "missing",
          taxPayableAccountUuid: "a",
          taxInputAccountUuid: "b",
        },
        { repository, ledgerRepository },
      ),
    ).rejects.toBeInstanceOf(FiscalPeriodNotFoundError);

    (repository.findFiscalPeriodByUuid as jest.Mock).mockResolvedValue(
      buildFiscalPeriod({ companyUuid: COMPANY_UUID }),
    );
    (repository.findAccountByUuid as jest.Mock).mockResolvedValue(null);

    await expect(
      getGstSummary(
        {
          tenantId: TENANT_ID,
          companyUuid: COMPANY_UUID,
          fiscalPeriodUuid: "fp",
          taxPayableAccountUuid: "missing-acct",
          taxInputAccountUuid: "b",
        },
        { repository, ledgerRepository },
      ),
    ).rejects.toBeInstanceOf(AccountNotFoundError);
  });
});
