"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createColumnHelper } from "@tanstack/react-table";
import type { SalesReturnResponseDto } from "@ledgerone/shared-types";
import { ArrowsRightLeftIcon } from "@ledgerone/ui";
import { PageHeader } from "@/components/ui/PageHeader";
import { Toolbar } from "@/components/ui/Toolbar";
import { SearchBox } from "@/components/ui/SearchBox";
import { Pagination } from "@/components/ui/Pagination";
import { DataTable } from "@/components/data/DataTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useCurrentCompany } from "@/hooks/use-current-company";
import { CompanyContextBar } from "../components/CompanyContextBar";
import { useSalesReturnsByCompany } from "../hooks/use-sales-returns";
import { getSalesErrorMessage } from "../utils/sales-error-messages";

const PAGE_SIZE = 10;
const columnHelper = createColumnHelper<SalesReturnResponseDto>();

export function SalesReturnListScreen() {
  const { companyUuid } = useCurrentCompany();

  return (
    <div>
      <PageHeader
        title="Sales Returns"
        description="Track Customer RMAs, physical receipt, condition inspection, restocking, and generated Credit Notes (Ch.52)."
      />
      <CompanyContextBar />

      {companyUuid && <SalesReturnsTable companyUuid={companyUuid} />}
    </div>
  );
}

function SalesReturnsTable({ companyUuid }: { companyUuid: string }) {
  const router = useRouter();
  const returnsQuery = useSalesReturnsByCompany(companyUuid);

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const items = returnsQuery.data ?? [];
    const term = search.trim().toLowerCase();
    if (!term) return items;
    return items.filter(
      (r) =>
        r.returnNumber.toLowerCase().includes(term) ||
        r.status.toLowerCase().includes(term) ||
        (r.reason ?? "").toLowerCase().includes(term),
    );
  }, [returnsQuery.data, search]);

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const columns = useMemo(
    () => [
      columnHelper.accessor("returnNumber", { header: "Return #" }),
      columnHelper.accessor("status", {
        header: "Status",
        cell: (info) => <StatusBadge status={info.getValue()} />,
      }),
      columnHelper.accessor("returnDate", { header: "Return Date" }),
      columnHelper.accessor("reason", {
        header: "Reason",
        cell: (info) => info.getValue() ?? "—",
      }),
      columnHelper.accessor("creditNoteUuid", {
        header: "Credit Note",
        cell: (info) => (info.getValue() ? "Generated" : "—"),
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
          placeholder="Search by return #, reason, or status…"
        />
      </Toolbar>

      <DataTable
        columns={columns}
        data={paged}
        isLoading={returnsQuery.isLoading}
        isError={returnsQuery.isError}
        errorMessage={getSalesErrorMessage(returnsQuery.error)}
        emptyIcon={<ArrowsRightLeftIcon className="h-6 w-6" />}
        emptyTitle={search ? "No Sales Returns match your search" : "No Sales Returns yet"}
        emptyDescription={
          search
            ? "Try a different search term."
            : "Open a Posted or Partially Paid Invoice to request a Sales Return."
        }
        onRowClick={(ret) => router.push(`/sales-returns/${ret.uuid}`)}
        getRowKey={(ret) => ret.uuid}
      />
      <Pagination page={page} pageSize={PAGE_SIZE} totalItems={filtered.length} onPageChange={setPage} />
    </div>
  );
}
