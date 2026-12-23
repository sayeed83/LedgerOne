"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createColumnHelper } from "@tanstack/react-table";
import type { DebitNoteResponseDto } from "@ledgerone/shared-types";
import { ArrowsRightLeftIcon } from "@ledgerone/ui";
import { PageHeader } from "@/components/ui/PageHeader";
import { Toolbar } from "@/components/ui/Toolbar";
import { SearchBox } from "@/components/ui/SearchBox";
import { Pagination } from "@/components/ui/Pagination";
import { DataTable } from "@/components/data/DataTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useCurrentCompany } from "@/hooks/use-current-company";
import { CompanyContextBar } from "@/modules/sales/components/CompanyContextBar";
import { useDebitNotesByCompany } from "../hooks/use-debit-notes";
import { getPurchaseErrorMessage } from "../utils/purchase-error-messages";

const PAGE_SIZE = 10;
const columnHelper = createColumnHelper<DebitNoteResponseDto>();

export function DebitNoteListScreen() {
  const { companyUuid } = useCurrentCompany();

  return (
    <div>
      <PageHeader
        title="Debit Notes"
        description="Manage Debit Notes reducing Posted Purchase Invoices via reversing AP Journal Entries (Ch.59)."
      />
      <CompanyContextBar />

      {companyUuid && <DebitNotesTable companyUuid={companyUuid} />}
    </div>
  );
}

function DebitNotesTable({ companyUuid }: { companyUuid: string }) {
  const router = useRouter();
  const debitNotesQuery = useDebitNotesByCompany(companyUuid);

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const items = debitNotesQuery.data ?? [];
    const term = search.trim().toLowerCase();
    if (!term) return items;
    return items.filter(
      (dn) =>
        dn.debitNoteNumber.toLowerCase().includes(term) ||
        dn.status.toLowerCase().includes(term) ||
        dn.reason.toLowerCase().includes(term),
    );
  }, [debitNotesQuery.data, search]);

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const columns = useMemo(
    () => [
      columnHelper.accessor("debitNoteNumber", { header: "Debit Note #" }),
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
          placeholder="Search by debit note #, reason, or status…"
        />
      </Toolbar>

      <DataTable
        columns={columns}
        data={paged}
        isLoading={debitNotesQuery.isLoading}
        isError={debitNotesQuery.isError}
        errorMessage={getPurchaseErrorMessage(debitNotesQuery.error)}
        emptyIcon={<ArrowsRightLeftIcon className="h-6 w-6" />}
        emptyTitle={search ? "No Debit Notes match your search" : "No Debit Notes yet"}
        emptyDescription={
          search
            ? "Try a different search term."
            : "Open a Posted or Partially Paid Purchase Invoice to issue a Debit Note."
        }
        onRowClick={(dn) => router.push(`/debit-notes/${dn.uuid}`)}
        getRowKey={(dn) => dn.uuid}
      />
      <Pagination page={page} pageSize={PAGE_SIZE} totalItems={filtered.length} onPageChange={setPage} />
    </div>
  );
}
