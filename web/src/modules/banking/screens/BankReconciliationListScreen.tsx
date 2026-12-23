"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createColumnHelper } from "@tanstack/react-table";
import { BankAccountStatus, type BankReconciliationResponseDto } from "@ledgerone/shared-types";
import { ShieldCheckIcon, Drawer, ErrorAlert, LoadingButton, Select, TextInput } from "@ledgerone/ui";
import { PageHeader } from "@/components/ui/PageHeader";
import { Toolbar } from "@/components/ui/Toolbar";
import { SearchBox } from "@/components/ui/SearchBox";
import { Pagination } from "@/components/ui/Pagination";
import { DataTable } from "@/components/data/DataTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useCurrentCompany } from "@/hooks/use-current-company";
import { CompanyContextBar } from "@/modules/sales/components/CompanyContextBar";
import { useBankAccountsByCompany } from "../hooks/use-bank-accounts";
import { useCreateReconciliation, useReconciliationsByCompany } from "../hooks/use-bank-reconciliations";
import { getBankingErrorMessage } from "../utils/banking-error-messages";

const PAGE_SIZE = 10;
const columnHelper = createColumnHelper<BankReconciliationResponseDto>();

export function BankReconciliationListScreen() {
  const { companyUuid } = useCurrentCompany();

  return (
    <div>
      <PageHeader
        title="Reconciliation"
        description="Match Bank Account Ledger balances against bank statements and resolve timing differences (Ch.64, REC-001–REC-003)."
      />
      <CompanyContextBar />

      {companyUuid && <ReconciliationsTable companyUuid={companyUuid} />}
    </div>
  );
}

function ReconciliationsTable({ companyUuid }: { companyUuid: string }) {
  const router = useRouter();
  const reconciliationsQuery = useReconciliationsByCompany(companyUuid);
  const createReconciliation = useCreateReconciliation(companyUuid);
  const bankAccountsQuery = useBankAccountsByCompany(companyUuid, BankAccountStatus.Active);

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [bankAccountUuid, setBankAccountUuid] = useState("");
  const [statementDate, setStatementDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [statementEndingBalance, setStatementEndingBalance] = useState("");
  const [notes, setNotes] = useState("");

  const bankAccountOptions = useMemo(
    () =>
      (bankAccountsQuery.data ?? []).map((b) => ({
        value: b.uuid,
        label: `${b.accountName} — ${b.bankName} (${b.accountNumberMasked})`,
      })),
    [bankAccountsQuery.data],
  );

  const filtered = useMemo(() => {
    const items = reconciliationsQuery.data ?? [];
    const term = search.trim().toLowerCase();
    if (!term) return items;
    return items.filter(
      (r) =>
        r.statementDate.toLowerCase().includes(term) ||
        r.status.toLowerCase().includes(term) ||
        (r.notes ?? "").toLowerCase().includes(term),
    );
  }, [reconciliationsQuery.data, search]);

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const columns = useMemo(
    () => [
      columnHelper.accessor("statementDate", { header: "Statement Date" }),
      columnHelper.accessor("status", {
        header: "Status",
        cell: (info) => <StatusBadge status={info.getValue()} />,
      }),
      columnHelper.accessor("systemBalance", { header: "System Balance" }),
      columnHelper.accessor("statementEndingBalance", { header: "Statement Balance" }),
      columnHelper.accessor("adjustedSystemBalance", { header: "Adjusted Balance" }),
      columnHelper.accessor("differenceAmount", { header: "Difference" }),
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
          placeholder="Search by statement date, notes, or status…"
        />
        <LoadingButton size="sm" isLoading={false} onClick={() => setIsCreateOpen(true)}>
          Start Reconciliation
        </LoadingButton>
      </Toolbar>

      <DataTable
        columns={columns}
        data={paged}
        isLoading={reconciliationsQuery.isLoading}
        isError={reconciliationsQuery.isError}
        errorMessage={getBankingErrorMessage(reconciliationsQuery.error)}
        emptyIcon={<ShieldCheckIcon className="h-6 w-6" />}
        emptyTitle={search ? "No Reconciliations match your search" : "No Reconciliations yet"}
        emptyDescription={
          search
            ? "Try a different search term."
            : "Start a reconciliation against your latest bank statement balance."
        }
        onRowClick={(r) => router.push(`/bank-reconciliations/${r.uuid}`)}
        getRowKey={(r) => r.uuid}
      />
      <Pagination page={page} pageSize={PAGE_SIZE} totalItems={filtered.length} onPageChange={setPage} />

      <Drawer
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Start Bank Reconciliation"
        description="Snapshots the Bank Account's current GL balance and compares it to the statement ending balance (REC-001)."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            createReconciliation.mutate(
              {
                bankAccountUuid,
                statementDate,
                statementEndingBalance: statementEndingBalance.trim(),
                notes: notes.trim() || null,
              },
              {
                onSuccess: (created) => {
                  setIsCreateOpen(false);
                  router.push(`/bank-reconciliations/${created.uuid}`);
                },
              },
            );
          }}
        >
          <ErrorAlert message={getBankingErrorMessage(createReconciliation.error)} />
          <Select
            label="Bank Account"
            placeholder="Select Active Bank Account"
            options={bankAccountOptions}
            value={bankAccountUuid}
            onChange={setBankAccountUuid}
          />
          <TextInput
            label="Statement Date"
            type="date"
            value={statementDate}
            onChange={(e) => setStatementDate(e.target.value)}
            required
          />
          <TextInput
            label="Statement Ending Balance"
            placeholder="49850.00"
            value={statementEndingBalance}
            onChange={(e) => setStatementEndingBalance(e.target.value)}
            required
          />
          <TextInput
            label="Notes"
            placeholder="Optional period or statement notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
          <LoadingButton
            type="submit"
            isLoading={createReconciliation.isPending}
            disabled={!bankAccountUuid || !statementEndingBalance.trim()}
            loadingLabel="Starting…"
            className="w-full"
          >
            Start Reconciliation
          </LoadingButton>
        </form>
      </Drawer>
    </div>
  );
}
