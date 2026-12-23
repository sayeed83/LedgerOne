"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  AccountStatus,
  AccountType,
  type AccountResponseDto,
  type FinancialYearResponseDto,
  type FiscalPeriodResponseDto,
  type GstSummaryResponseDto,
  type TaxRuleResponseDto,
} from "@ledgerone/shared-types";
import {
  Alert,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  LoadingButton,
  PercentIcon,
  Select,
  TextInput,
} from "@ledgerone/ui";
import * as accountingService from "@/services/accounting.service";
import type { ApiError } from "@/services/api-client";
import { PageHeader } from "@/components/ui/PageHeader";
import { useCurrentCompany } from "@/hooks/use-current-company";
import { CompanyContextBar } from "../components/CompanyContextBar";
import { useTaxGroups } from "../hooks/use-tax-groups";
import { getAccountingErrorMessage } from "../utils/accounting-error-messages";

export function GstSummaryScreen() {
  const router = useRouter();
  const { companyUuid } = useCurrentCompany();

  return (
    <div>
      <PageHeader
        title="GST Period Summary"
        description="Output Tax minus eligible Input Tax Credit strictly within a Fiscal Period (Ch.66, GST-003), plus date-based Tax Rule lookup (TXR-002)."
        actions={
          <LoadingButton
            variant="ghost"
            size="sm"
            isLoading={false}
            onClick={() => router.push("/accounting/tax")}
          >
            Back to Tax Groups
          </LoadingButton>
        }
      />
      <CompanyContextBar />

      {companyUuid && <GstSummaryBody companyUuid={companyUuid} />}
    </div>
  );
}

function GstSummaryBody({ companyUuid }: { companyUuid: string }) {
  const financialYearsQuery = useQuery<FinancialYearResponseDto[], ApiError>({
    queryKey: ["accounting", "financial-years", "for-gst", companyUuid],
    queryFn: () => accountingService.listFinancialYears(companyUuid),
  });
  const [financialYearUuid, setFinancialYearUuid] = useState("");
  const periodsQuery = useQuery<FiscalPeriodResponseDto[], ApiError>({
    queryKey: ["accounting", "fiscal-periods", "for-gst", financialYearUuid],
    queryFn: () => accountingService.listFiscalPeriods(financialYearUuid),
    enabled: Boolean(financialYearUuid),
  });
  const accountsQuery = useQuery<AccountResponseDto[], ApiError>({
    queryKey: ["accounting", "accounts", "for-gst", companyUuid],
    queryFn: () => accountingService.listAccounts({ companyUuid, status: AccountStatus.Active }),
  });
  const taxGroupsQuery = useTaxGroups(companyUuid);

  const [fiscalPeriodUuid, setFiscalPeriodUuid] = useState("");
  const [taxPayableAccountUuid, setTaxPayableAccountUuid] = useState("");
  const [taxInputAccountUuid, setTaxInputAccountUuid] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState<{
    fiscalPeriodUuid: string;
    taxPayableAccountUuid: string;
    taxInputAccountUuid: string;
  } | null>(null);

  const [resolveTaxGroupUuid, setResolveTaxGroupUuid] = useState("");
  const [transactionDate, setTransactionDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [resolveParams, setResolveParams] = useState<{ taxGroupUuid: string; transactionDate: string } | null>(null);

  const financialYearOptions = useMemo(
    () =>
      (financialYearsQuery.data ?? []).map((fy) => ({
        value: fy.uuid,
        label: `${fy.startDate.slice(0, 10)} → ${fy.endDate.slice(0, 10)} (${fy.status})`,
      })),
    [financialYearsQuery.data],
  );
  const periodOptions = useMemo(
    () =>
      (periodsQuery.data ?? []).map((p) => ({
        value: p.uuid,
        label: `${p.startDate.slice(0, 10)} → ${p.endDate.slice(0, 10)} (${p.status})`,
      })),
    [periodsQuery.data],
  );
  const payableOptions = useMemo(
    () =>
      (accountsQuery.data ?? [])
        .filter((a) => a.accountType === AccountType.Liability && a.isPostingAccount)
        .map((a) => ({ value: a.uuid, label: `${a.code} — ${a.name}` })),
    [accountsQuery.data],
  );
  const inputOptions = useMemo(
    () =>
      (accountsQuery.data ?? [])
        .filter((a) => a.accountType === AccountType.Asset && a.isPostingAccount)
        .map((a) => ({ value: a.uuid, label: `${a.code} — ${a.name}` })),
    [accountsQuery.data],
  );
  const taxGroupOptions = useMemo(
    () => (taxGroupsQuery.data ?? []).map((g) => ({ value: g.uuid, label: g.name })),
    [taxGroupsQuery.data],
  );

  const summaryQuery = useQuery<GstSummaryResponseDto, ApiError>({
    queryKey: ["accounting", "gst-summary", companyUuid, submittedQuery],
    queryFn: () =>
      accountingService.getGstSummary({
        companyUuid,
        fiscalPeriodUuid: submittedQuery!.fiscalPeriodUuid,
        taxPayableAccountUuid: submittedQuery!.taxPayableAccountUuid,
        taxInputAccountUuid: submittedQuery!.taxInputAccountUuid,
      }),
    enabled: Boolean(submittedQuery),
  });

  const resolvedRuleQuery = useQuery<TaxRuleResponseDto, ApiError>({
    queryKey: ["accounting", "tax-rule-resolve", resolveParams],
    queryFn: () =>
      accountingService.resolveTaxRule(resolveParams!.taxGroupUuid, resolveParams!.transactionDate),
    enabled: Boolean(resolveParams),
  });

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader className="flex-row items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-500/15 text-primary-400">
            <PercentIcon className="h-5 w-5" />
          </span>
          <CardTitle>Net Tax Payable (GST-003)</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 pt-4">
          <form
            className="grid grid-cols-1 gap-4 md:grid-cols-3"
            onSubmit={(event) => {
              event.preventDefault();
              setSubmittedQuery({ fiscalPeriodUuid, taxPayableAccountUuid, taxInputAccountUuid });
            }}
          >
            <Select
              label="Financial Year"
              placeholder="Select Financial Year"
              options={financialYearOptions}
              value={financialYearUuid}
              onChange={(value) => {
                setFinancialYearUuid(value);
                setFiscalPeriodUuid("");
              }}
            />
            <Select
              label="Fiscal Period"
              placeholder={financialYearUuid ? "Select Fiscal Period" : "Select a Financial Year first"}
              options={periodOptions}
              value={fiscalPeriodUuid}
              onChange={setFiscalPeriodUuid}
            />
            <Select
              label="Output Tax Payable Account (Liability)"
              placeholder="Select Tax Payable account"
              options={payableOptions}
              value={taxPayableAccountUuid}
              onChange={setTaxPayableAccountUuid}
            />
            <Select
              label="Input Tax Credit Account (Asset)"
              placeholder="Select Tax Input Credit account"
              options={inputOptions}
              value={taxInputAccountUuid}
              onChange={setTaxInputAccountUuid}
            />
            <div className="md:col-span-3">
              <LoadingButton
                type="submit"
                size="sm"
                isLoading={summaryQuery.isFetching}
                disabled={!fiscalPeriodUuid || !taxPayableAccountUuid || !taxInputAccountUuid}
                loadingLabel="Calculating…"
              >
                Calculate GST Summary
              </LoadingButton>
            </div>
          </form>

          {summaryQuery.isError && (
            <Alert
              variant="error"
              message={getAccountingErrorMessage(summaryQuery.error) ?? "Failed to compute GST summary."}
            />
          )}

          {summaryQuery.data && (
            <dl className="grid grid-cols-1 gap-4 border-t border-surface-border light:border-light-surface-border pt-4 sm:grid-cols-3">
              <Field label="Output Tax (Collected)" value={summaryQuery.data.outputTax} />
              <Field label="Input Tax Credit (Eligible)" value={summaryQuery.data.inputTaxCredit} />
              <Field label="Net Tax Payable" value={summaryQuery.data.netTaxPayable} />
              <Field
                label="Period Range"
                value={`${summaryQuery.data.periodStartDate} → ${summaryQuery.data.periodEndDate}`}
              />
              <Field label="Period Status" value={summaryQuery.data.periodStatus} />
            </dl>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Tax Rule Date Resolver (TXR-002)</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 pt-4">
          <form
            className="grid grid-cols-1 gap-4 md:grid-cols-3"
            onSubmit={(event) => {
              event.preventDefault();
              setResolveParams({ taxGroupUuid: resolveTaxGroupUuid, transactionDate });
            }}
          >
            <Select
              label="Tax Group"
              placeholder="Select Tax Group"
              options={taxGroupOptions}
              value={resolveTaxGroupUuid}
              onChange={setResolveTaxGroupUuid}
            />
            <TextInput
              label="Transaction Date"
              type="date"
              value={transactionDate}
              onChange={(e) => setTransactionDate(e.target.value)}
              required
            />
            <div className="flex items-end">
              <LoadingButton
                type="submit"
                size="sm"
                isLoading={resolvedRuleQuery.isFetching}
                disabled={!resolveTaxGroupUuid || !transactionDate}
                loadingLabel="Resolving…"
              >
                Resolve Applicable Rate
              </LoadingButton>
            </div>
          </form>

          {resolvedRuleQuery.isError && (
            <Alert
              variant="error"
              message={getAccountingErrorMessage(resolvedRuleQuery.error) ?? "No Tax Rule found for that date."}
            />
          )}

          {resolvedRuleQuery.data && (
            <dl className="grid grid-cols-1 gap-4 border-t border-surface-border light:border-light-surface-border pt-4 sm:grid-cols-3">
              <Field label="Applicable Rate (%)" value={`${resolvedRuleQuery.data.rate}%`} />
              <Field label="Effective From" value={resolvedRuleQuery.data.effectiveFrom.slice(0, 10)} />
              <Field
                label="Effective To"
                value={resolvedRuleQuery.data.effectiveTo ? resolvedRuleQuery.data.effectiveTo.slice(0, 10) : "Open-ended"}
              />
            </dl>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-ink-muted light:text-light-ink-muted">{label}</dt>
      <dd className="mt-1 text-sm font-medium text-ink light:text-light-ink">{value}</dd>
    </div>
  );
}
