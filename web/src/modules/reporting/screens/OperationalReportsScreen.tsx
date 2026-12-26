"use client";

import Link from "next/link";
import { ErrorAlert } from "@ledgerone/ui";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useCurrentCompany } from "@/hooks/use-current-company";
import { CompanyContextBar } from "@/modules/sales/components/CompanyContextBar";
import { useFinancialOverview, useOperationalReport } from "../hooks/use-reporting";
import { getReportingErrorMessage } from "../utils/reporting-error-messages";

export function OperationalReportsScreen() {
  const { companyUuid } = useCurrentCompany();

  return (
    <div>
      <PageHeader
        title="Financial & Operational Reports"
        description="Period-aware Financial Overview (Ch.81, FRP-001) and real-time cross-module Operational Reports (Ch.82, OPR-001–OPR-003)."
      />
      <CompanyContextBar />
      {companyUuid && <ReportsContent companyUuid={companyUuid} />}
    </div>
  );
}

function ReportsContent({ companyUuid }: { companyUuid: string }) {
  const financialQuery = useFinancialOverview(companyUuid);
  const operationalQuery = useOperationalReport(companyUuid);

  if (financialQuery.error || operationalQuery.error) {
    return (
      <ErrorAlert
        message={getReportingErrorMessage(financialQuery.error ?? operationalQuery.error)}
      />
    );
  }

  const financial = financialQuery.data;
  const operational = operationalQuery.data;

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-surface-border light:border-light-surface-border bg-surface-card light:bg-light-surface-card p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-ink light:text-light-ink">Financial Overview (Ch.81)</h2>
            <p className="text-sm text-ink-muted light:text-light-ink-muted">{financial?.statusReason ?? "Loading..."}</p>
          </div>
          {financial && <StatusBadge status={financial.reportStatus} />}
        </div>

        {financial && (
          <>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <MetricCard label="Open Fiscal Periods" value={financial.openFiscalPeriodsCount} />
              <MetricCard label="Closed Fiscal Periods" value={financial.closedFiscalPeriodsCount} />
              <MetricCard label="Posted Journal Entries" value={financial.postedJournalEntriesCount} />
              <MetricCard
                label="GL Balance Check"
                value={financial.isBalanced ? "BALANCED" : "UNBALANCED"}
              />
              <MetricCard label="Total Posted Debit" value={financial.totalPostedDebit} />
              <MetricCard label="Total Posted Credit" value={financial.totalPostedCredit} />
              <MetricCard
                label="Multi-Company Elimination"
                value={financial.multiCompanyEliminationStatus}
              />
              <MetricCard
                label="Generated At"
                value={new Date(financial.generatedAt).toLocaleString()}
              />
            </div>

            <div className="mt-4 flex flex-wrap gap-3">
              {financial.drillDownLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="rounded-md border border-surface-borderStrong light:border-light-surface-borderStrong bg-surface-sunken light:bg-light-surface-sunken px-3 py-1.5 text-sm font-medium text-ink light:text-light-ink hover:bg-white/[0.06] light:hover:bg-black/[0.04]"
                >
                  {link.label} →
                </Link>
              ))}
            </div>
          </>
        )}
      </section>

      <section className="rounded-lg border border-surface-border light:border-light-surface-border bg-surface-card light:bg-light-surface-card p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-ink light:text-light-ink">Operational Report (Ch.82)</h2>
            <p className="text-sm text-ink-muted light:text-light-ink-muted">
              {operational?.readOnlyNotice ?? "Loading cross-module operational snapshot..."}
            </p>
          </div>
          {operational && (
            <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-xs font-medium text-emerald-400 light:bg-emerald-50 light:text-emerald-700">
              {operational.freshness} • {new Date(operational.generatedAt).toLocaleString()}
            </span>
          )}
        </div>

        {operational && (
          <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <DomainCard
              title="Sales & AR"
              href="/invoices"
              rows={[
                ["Open Quotations", operational.sales.openQuotations],
                ["Open Sales Orders", operational.sales.openOrders],
                ["Posted Invoices", operational.sales.postedInvoicesCount],
                ["Posted Revenue", operational.sales.postedInvoicesTotal],
                ["Outstanding AR", operational.sales.outstandingAr],
                ["Open Returns", operational.sales.openReturns],
              ]}
            />
            <DomainCard
              title="Purchase & AP"
              href="/purchase-invoices"
              rows={[
                ["Pending Requests", operational.purchase.pendingRequests],
                ["Open Purchase Orders", operational.purchase.openOrders],
                ["Posted Bills", operational.purchase.postedBillsCount],
                ["Posted Bills Total", operational.purchase.postedBillsTotal],
                ["Outstanding AP", operational.purchase.outstandingAp],
              ]}
            />
            <DomainCard
              title="Inventory"
              href="/inventory/stocks"
              rows={[
                ["Active Products", operational.inventory.activeProducts],
                ["Active Warehouses", operational.inventory.warehouses],
                ["Stock Records", operational.inventory.stockRecords],
                ["Zero/Depleted Stock", operational.inventory.zeroStockRecords],
              ]}
            />
            <DomainCard
              title="Banking"
              href="/bank-accounts"
              rows={[
                ["Active Bank Accounts", operational.banking.activeBankAccounts],
                ["Issued Cheques", operational.banking.issuedCheques],
                ["Pending Payments", operational.banking.pendingPayments],
              ]}
            />
            <DomainCard
              title="CRM Pipeline"
              href="/opportunities"
              rows={[
                ["Total Leads", operational.crm.totalLeads],
                ["Qualified Leads", operational.crm.qualifiedLeads],
                ["Converted Leads", operational.crm.convertedLeads],
                ["Open Opportunities", operational.crm.openOpportunities],
                ["Pipeline Value", operational.crm.pipelineValue],
                ["Weighted Forecast", operational.crm.weightedForecast],
                ["CRM Customers", operational.crm.crmCustomers],
              ]}
            />
            <DomainCard
              title="Payroll & Workforce"
              href="/payroll-runs"
              rows={[
                ["Active Employees", operational.payroll.activeEmployees],
                ["Unlocked Attendance", operational.payroll.unlockedAttendanceRecords],
                ["Pending Leave Requests", operational.payroll.pendingLeaveRequests],
                ["Latest Run Gross Pay", operational.payroll.latestRunGrossPay],
                ["Latest Run Net Pay", operational.payroll.latestRunNetPay],
              ]}
            />
          </div>
        )}
      </section>
    </div>
  );
}

function MetricCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-md border border-surface-border light:border-light-surface-border bg-surface-sunken light:bg-light-surface-sunken p-3">
      <div className="text-xs font-medium uppercase tracking-wide text-ink-faint light:text-light-ink-faint">{label}</div>
      <div className="mt-1 text-base font-semibold text-ink light:text-light-ink">{value}</div>
    </div>
  );
}

function DomainCard({
  title,
  href,
  rows,
}: {
  title: string;
  href: string;
  rows: Array<[string, string | number]>;
}) {
  return (
    <div className="flex flex-col justify-between rounded-md border border-surface-border light:border-light-surface-border p-4">
      <div>
        <h3 className="text-sm font-semibold text-ink light:text-light-ink">{title}</h3>
        <dl className="mt-3 space-y-1.5 text-sm">
          {rows.map(([label, value]) => (
            <div key={label} className="flex items-center justify-between gap-2">
              <dt className="text-ink-muted light:text-light-ink-muted">{label}</dt>
              <dd className="font-medium text-ink light:text-light-ink">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="mt-4 pt-2 border-t border-surface-border light:border-light-surface-border">
        <Link href={href} className="text-xs font-medium text-primary-400 light:text-primary-600 hover:underline">
          Drill down →
        </Link>
      </div>
    </div>
  );
}
