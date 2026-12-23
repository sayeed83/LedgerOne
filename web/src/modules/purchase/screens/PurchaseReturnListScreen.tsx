"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createColumnHelper } from "@tanstack/react-table";
import type { PurchaseReturnResponseDto } from "@ledgerone/shared-types";
import { ArrowsRightLeftIcon } from "@ledgerone/ui";
import { PageHeader } from "@/components/ui/PageHeader";
import { Toolbar } from "@/components/ui/Toolbar";
import { SearchBox } from "@/components/ui/SearchBox";
import { Pagination } from "@/components/ui/Pagination";
import { DataTable } from "@/components/data/DataTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useCurrentCompany } from "@/hooks/use-current-company";
import { CompanyContextBar } from "@/modules/sales/components/CompanyContextBar";
import { usePurchaseReturnsByCompany } from "../hooks/use-purchase-returns";
import { getPurchaseErrorMessage } from "../utils/purchase-error-messages";

const PAGE_SIZE = 10;
const columnHelper = createColumnHelper<PurchaseReturnResponseDto>();

export function PurchaseReturnListScreen() {
  const { companyUuid } = useCurrentCompany();

  return (
    <div>
      <PageHeader
        title="Purchase Returns"
        description="Return defective or excess goods to Vendors, issuing Stock (PRT-002) and generating Debit Notes (PRT-003, Ch.60)."
      />
      <CompanyContextBar />

      {companyUuid && <PurchaseReturnsTable companyUuid={companyUuid} />}
    </div>
  );
}

function PurchaseReturnsTable({ companyUuid }: { companyUuid: string }) {
  const router = useRouter();
  const returnsQuery = usePurchaseReturnsByCompany(companyUuid);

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
        r.reason.toLowerCase().includes(term),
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
      columnHelper.accessor("reason", {
        header: "Reason",
        cell: (info) => info.getValue().replace(/_/g, " "),
      }),
      columnHelper.accessor("returnDate", { header: "Return Date" }),
      columnHelper.accessor("shippedAt", {
        header: "Shipped",
        cell: (info) => info.getValue()?.slice(0, 10) ?? "—",
      }),
      columnHelper.accessor("completedAt", {
        header: "Completed",
        cell: (info) => info.getValue()?.slice(0, 10) ?? "—",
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
        errorMessage={getPurchaseErrorMessage(returnsQuery.error)}
        emptyIcon={<ArrowsRightLeftIcon className="h-6 w-6" />}
        emptyTitle={search ? "No Purchase Returns match your search" : "No Purchase Returns yet"}
        emptyDescription={
          search
            ? "Try a different search term."
            : "Open an Accepted Goods Receipt to initiate a Purchase Return."
        }
        onRowClick={(r) => router.push(`/purchase-returns/${r.uuid}`)}
        getRowKey={(r) => r.uuid}
      />
      <Pagination page={page} pageSize={PAGE_SIZE} totalItems={filtered.length} onPageChange={setPage} />
    </div>
  );
}
