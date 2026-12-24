"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { createColumnHelper } from "@tanstack/react-table";
import {
  CurrencyStatus,
  type CurrencyResponseDto,
  type PayrollRunResponseDto,
} from "@ledgerone/shared-types";
import { BookOpenIcon, Drawer, ErrorAlert, LoadingButton, Select, TextInput } from "@ledgerone/ui";
import * as accountingService from "@/services/accounting.service";
import type { ApiError } from "@/services/api-client";
import { PageHeader } from "@/components/ui/PageHeader";
import { Toolbar } from "@/components/ui/Toolbar";
import { SearchBox } from "@/components/ui/SearchBox";
import { Pagination } from "@/components/ui/Pagination";
import { DataTable } from "@/components/data/DataTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useCurrentCompany } from "@/hooks/use-current-company";
import { CompanyContextBar } from "@/modules/sales/components/CompanyContextBar";
import { useCreatePayrollRun, usePayrollRunsByCompany } from "../hooks/use-payroll-runs";
import { getPayrollErrorMessage } from "../utils/payroll-error-messages";

const PAGE_SIZE = 10;
const columnHelper = createColumnHelper<PayrollRunResponseDto>();

export function PayrollRunListScreen() {
  const { companyUuid } = useCurrentCompany();

  return (
    <div>
      <PageHeader
        title="Payroll Runs"
        description="Calculate compensation, approve once time data is locked (PAY-101), post to GL (PAY-103), and disburse (Ch.78)."
      />
      <CompanyContextBar />
      {companyUuid && <PayrollRunsTable companyUuid={companyUuid} />}
    </div>
  );
}

function PayrollRunsTable({ companyUuid }: { companyUuid: string }) {
  const router = useRouter();
  const runsQuery = usePayrollRunsByCompany(companyUuid);
  const currenciesQuery = useQuery<CurrencyResponseDto[], ApiError>({
    queryKey: ["accounting", "currencies", "for-payroll-run-select"],
    queryFn: () => accountingService.listCurrencies(CurrencyStatus.Active),
  });
  const createRun = useCreatePayrollRun(companyUuid);

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [runNumber, setRunNumber] = useState("");
  const [currencyUuid, setCurrencyUuid] = useState("");
  const [periodStart, setPeriodStart] = useState(() => {
    const d = new Date();
    return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)).toISOString().slice(0, 10);
  });
  const [periodEnd, setPeriodEnd] = useState(() => new Date().toISOString().slice(0, 10));
  const [postingDate, setPostingDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [isOffCycle, setIsOffCycle] = useState(false);
  const [notes, setNotes] = useState("");

  const currencyOptions = useMemo(
    () => (currenciesQuery.data ?? []).map((c) => ({ value: c.uuid, label: `${c.isoCode} — ${c.name}` })),
    [currenciesQuery.data],
  );

  const filtered = useMemo(() => {
    const items = runsQuery.data ?? [];
    const term = search.trim().toLowerCase();
    if (!term) return items;
    return items.filter(
      (r) => r.runNumber.toLowerCase().includes(term) || r.status.toLowerCase().includes(term),
    );
  }, [runsQuery.data, search]);

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const columns = useMemo(
    () => [
      columnHelper.accessor("runNumber", { header: "Run #" }),
      columnHelper.accessor("periodStart", { header: "Start" }),
      columnHelper.accessor("periodEnd", { header: "End" }),
      columnHelper.accessor("totalGrossPay", { header: "Gross Pay" }),
      columnHelper.accessor("totalDeductions", { header: "Deductions" }),
      columnHelper.accessor("totalNetPay", { header: "Net Pay" }),
      columnHelper.accessor("status", {
        header: "Status",
        cell: (info) => <StatusBadge status={info.getValue()} />,
      }),
    ],
    [],
  );

  return (
    <div>
      <Toolbar>
        <SearchBox
          value={search}
          onChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          placeholder="Search by run number or status…"
        />
        <LoadingButton size="sm" isLoading={false} onClick={() => setIsCreateOpen(true)}>
          Initiate Payroll Run
        </LoadingButton>
      </Toolbar>

      <DataTable
        columns={columns}
        data={paged}
        isLoading={runsQuery.isLoading}
        isError={runsQuery.isError}
        errorMessage={getPayrollErrorMessage(runsQuery.error)}
        emptyIcon={<BookOpenIcon className="h-6 w-6" />}
        emptyTitle={search ? "No Payroll Runs match your search" : "No Payroll Runs yet"}
        emptyDescription={
          search
            ? "Try a different search term."
            : "Initiate a periodic or off-cycle Payroll Run (Ch.78)."
        }
        onRowClick={(r) => router.push(`/payroll-runs/${r.uuid}`)}
        getRowKey={(r) => r.uuid}
      />
      <Pagination page={page} pageSize={PAGE_SIZE} totalItems={filtered.length} onPageChange={setPage} />

      <Drawer
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Initiate Payroll Run"
        description="Starts a new periodic or off-cycle Payroll Run for calculation (Ch.78.5, Ch.78.12)."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            createRun.mutate(
              {
                companyUuid,
                runNumber: runNumber.trim(),
                currencyUuid,
                periodStart,
                periodEnd,
                postingDate,
                isOffCycle,
                notes: notes.trim() || null,
              },
              {
                onSuccess: (created) => {
                  setIsCreateOpen(false);
                  router.push(`/payroll-runs/${created.uuid}`);
                },
              },
            );
          }}
        >
          <ErrorAlert message={getPayrollErrorMessage(createRun.error)} />
          <TextInput label="Run Number" placeholder="PR-2027-03" value={runNumber} onChange={(e) => setRunNumber(e.target.value)} required />
          <Select label="Currency" placeholder="Select Currency" options={currencyOptions} value={currencyUuid} onChange={setCurrencyUuid} />
          <TextInput label="Period Start" type="date" value={periodStart} onChange={(e) => setPeriodStart(e.target.value)} required />
          <TextInput label="Period End" type="date" value={periodEnd} onChange={(e) => setPeriodEnd(e.target.value)} required />
          <TextInput label="Posting Date" type="date" value={postingDate} onChange={(e) => setPostingDate(e.target.value)} required />
          <label className="flex items-center gap-2 text-sm text-ink light:text-light-ink cursor-pointer">
            <input
              type="checkbox"
              checked={isOffCycle}
              onChange={(e) => setIsOffCycle(e.target.checked)}
              className="h-4 w-4 rounded border-surface-border light:border-light-surface-border accent-primary-500"
            />
            <span>Off-cycle adjustment run (Ch.78.12)</span>
          </label>
          <TextInput label="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
          <LoadingButton
            type="submit"
            isLoading={createRun.isPending}
            disabled={!runNumber.trim() || !currencyUuid || !periodStart || !periodEnd || !postingDate}
            loadingLabel="Initiating…"
            className="w-full"
          >
            Initiate Run
          </LoadingButton>
        </form>
      </Drawer>
    </div>
  );
}
