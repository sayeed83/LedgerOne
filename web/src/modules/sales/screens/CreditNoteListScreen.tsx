"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createColumnHelper } from "@tanstack/react-table";
import type { CreditNoteResponseDto } from "@ledgerone/shared-types";
import { ArrowsRightLeftIcon } from "@ledgerone/ui";
import { PageHeader } from "@/components/ui/PageHeader";
import { Toolbar } from "@/components/ui/Toolbar";
import { SearchBox } from "@/components/ui/SearchBox";
import { Pagination } from "@/components/ui/Pagination";
import { DataTable } from "@/components/data/DataTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useCurrentCompany } from "@/hooks/use-current-company";
import { CompanyContextBar } from "../components/CompanyContextBar";
import { useCreditNotesByCompany } from "../hooks/use-credit-notes";
import { getSalesErrorMessage } from "../utils/sales-error-messages";

const PAGE_SIZE = 10;
const columnHelper = createColumnHelper<CreditNoteResponseDto>();

export function CreditNoteListScreen() {
  const { companyUuid } = useCurrentCompany();

  return (
    <div>
      <PageHeader
        title="Credit Notes"
        description="Manage Credit Notes reducing Posted Sales Invoices via reversing Journal Entries (Ch.51)."
      />
      <CompanyContextBar />

      {companyUuid && <CreditNotesTable companyUuid={companyUuid} />}
    </div>
  );
}

function CreditNotesTable({ companyUuid }: { companyUuid: string }) {
  const router = useRouter();
  const creditNotesQuery = useCreditNotesByCompany(companyUuid);

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const items = creditNotesQuery.data ?? [];
    const term = search.trim().toLowerCase();
    if (!term) return items;
    return items.filter(
      (cn) =>
        cn.creditNoteNumber.toLowerCase().includes(term) ||
        cn.status.toLowerCase().includes(term) ||
        cn.reason.toLowerCase().includes(term),
    );
  }, [creditNotesQuery.data, search]);

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const columns = useMemo(
    () => [
      columnHelper.accessor("creditNoteNumber", { header: "Credit Note #" }),
      columnHelper.accessor("status", {
        header: "Status",
        cell: (info) => <StatusBadge status={info.getValue()} />,
      }),
      columnHelper.accessor("reason", {
        header: "Reason",
        cell: (info) => info.getValue().replace(/_/g, " "),
      }),
      columnHelper.accessor("postingDate", { header: "Posting Date" }),
      columnHelper.accessor("subtotalAmount", { header: "Subtotal" }),
      columnHelper.accessor("taxAmount", { header: "Tax" }),
      columnHelper.accessor("totalAmount", { header: "Total" }),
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
          placeholder="Search by credit note #, reason, or status…"
        />
      </Toolbar>

      <DataTable
        columns={columns}
        data={paged}
        isLoading={creditNotesQuery.isLoading}
        isError={creditNotesQuery.isError}
        errorMessage={getSalesErrorMessage(creditNotesQuery.error)}
        emptyIcon={<ArrowsRightLeftIcon className="h-6 w-6" />}
        emptyTitle={search ? "No Credit Notes match your search" : "No Credit Notes yet"}
        emptyDescription={
          search
            ? "Try a different search term."
            : "Open a Posted or Partially Paid Invoice to issue a Credit Note."
        }
        onRowClick={(cn) => router.push(`/credit-notes/${cn.uuid}`)}
        getRowKey={(cn) => cn.uuid}
      />
      <Pagination page={page} pageSize={PAGE_SIZE} totalItems={filtered.length} onPageChange={setPage} />
    </div>
  );
}
