// GST Period Tax Summary read model (00_BUSINESS_RULES.md Ch.66, GST-003, ADR-029).
// Derives Output Tax, Input Tax Credit, and Net Tax Payable strictly within
// a Fiscal Period's [startDate, endDate] boundaries from immutable Ledger entries.
import { AccountNotFoundError, FiscalPeriodNotFoundError } from "../domain/errors/accounting.errors";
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

export interface GetGstSummaryInput {
  tenantId: bigint;
  companyUuid: string;
  fiscalPeriodUuid: string;
  taxPayableAccountUuid: string;
  taxInputAccountUuid: string;
}

export interface GstSummaryResult {
  companyUuid: string;
  fiscalPeriodUuid: string;
  periodStartDate: Date;
  periodEndDate: Date;
  periodStatus: string;
  taxPayableAccountUuid: string;
  taxPayableAccountCode: string;
  taxPayableAccountName: string;
  taxInputAccountUuid: string;
  taxInputAccountCode: string;
  taxInputAccountName: string;
  outputTax: string;
  inputTaxCredit: string;
  netTaxPayable: string;
}

export async function getGstSummary(
  input: GetGstSummaryInput,
  deps: { repository: IAccountingRepository; ledgerRepository: ILedgerRepository },
): Promise<GstSummaryResult> {
  const period = await deps.repository.findFiscalPeriodByUuid(input.tenantId, input.fiscalPeriodUuid);
  if (!period || period.companyUuid !== input.companyUuid) {
    throw new FiscalPeriodNotFoundError(input.fiscalPeriodUuid);
  }

  const taxPayableAccount = await deps.repository.findAccountByUuid(input.tenantId, input.taxPayableAccountUuid);
  if (!taxPayableAccount || taxPayableAccount.companyUuid !== input.companyUuid) {
    throw new AccountNotFoundError(input.taxPayableAccountUuid);
  }

  const taxInputAccount = await deps.repository.findAccountByUuid(input.tenantId, input.taxInputAccountUuid);
  if (!taxInputAccount || taxInputAccount.companyUuid !== input.companyUuid) {
    throw new AccountNotFoundError(input.taxInputAccountUuid);
  }

  const totals = await deps.ledgerRepository.sumLedgerEntriesByAccounts(
    input.tenantId,
    input.companyUuid,
    [taxPayableAccount.id, taxInputAccount.id],
    period.startDate,
    period.endDate,
  );

  const payableSum = totals.get(taxPayableAccount.id) ?? { totalDebit: "0", totalCredit: "0" };
  const inputSum = totals.get(taxInputAccount.id) ?? { totalDebit: "0", totalCredit: "0" };

  // Output Tax is liability (credit-normal); Input Tax Credit is asset/contra-liability (debit-normal) (Ch.66.14).
  const outputTaxScaled = toScaled(payableSum.totalCredit) - toScaled(payableSum.totalDebit);
  const inputTaxScaled = toScaled(inputSum.totalDebit) - toScaled(inputSum.totalCredit);
  const netTaxPayableScaled = outputTaxScaled - inputTaxScaled;

  return {
    companyUuid: input.companyUuid,
    fiscalPeriodUuid: period.uuid,
    periodStartDate: period.startDate,
    periodEndDate: period.endDate,
    periodStatus: period.status,
    taxPayableAccountUuid: taxPayableAccount.uuid,
    taxPayableAccountCode: taxPayableAccount.code,
    taxPayableAccountName: taxPayableAccount.name,
    taxInputAccountUuid: taxInputAccount.uuid,
    taxInputAccountCode: taxInputAccount.code,
    taxInputAccountName: taxInputAccount.name,
    outputTax: formatMoney(outputTaxScaled),
    inputTaxCredit: formatMoney(inputTaxScaled),
    netTaxPayable: formatMoney(netTaxPayableScaled),
  };
}
