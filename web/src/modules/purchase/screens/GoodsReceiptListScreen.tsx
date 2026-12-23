"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createColumnHelper } from "@tanstack/react-table";
import type { GoodsReceiptResponseDto } from "@ledgerone/shared-types";
import { ArrowsRightLeftIcon } from "@ledgerone/ui";
import { PageHeader } from "@/components/ui/PageHeader";
import { Toolbar } from "@/components/ui/Toolbar";
import { SearchBox } from "@/components/ui/SearchBox";
import { Pagination } from "@/components/ui/Pagination";
import { DataTable } from "@/components/data/DataTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useCurrentCompany } from "@/hooks/use-current-company";
import { CompanyContextBar } from "@/modules/sales/components/CompanyContextBar";
import { useGoodsReceiptsByCompany } from "../hooks/use-goods-receipts";
import { getPurchaseErrorMessage } from "../utils/purchase-error-messages";

const PAGE_SIZE = 10;
const columnHelper = createColumnHelper<GoodsReceiptResponseDto>();

export function GoodsReceiptListScreen() {
  const { companyUuid } = useCurrentCompany();

  return (
    <div>
      <PageHeader
        title="Goods Receipts"
        description="Track physical receiving, quality inspection (GRC-003), and Stock Receipt movements (Ch.57)."
      />
      <CompanyContextBar />

      {companyUuid && <GoodsReceiptsTable companyUuid={companyUuid} />}
    </div>
  );
}

function GoodsReceiptsTable({ companyUuid }: { companyUuid: string }) {
  const router = useRouter();
  const receiptsQuery = useGoodsReceiptsByCompany(companyUuid);

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const items = receiptsQuery.data ?? [];
    const term = search.trim().toLowerCase();
    if (!term) return items;
    return items.filter(
      (r) => r.receiptNumber.toLowerCase().includes(term) || r.status.toLowerCase().includes(term),
    );
  }, [receiptsQuery.data, search]);

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const columns = useMemo(
    () => [
      columnHelper.accessor("receiptNumber", { header: "GRN #" }),
      columnHelper.accessor("status", {
        header: "Status",
        cell: (info) => <StatusBadge status={info.getValue()} />,
      }),
      columnHelper.accessor("receiptDate", { header: "Receipt Date" }),
      columnHelper.accessor("lines", {
        header: "Lines",
        cell: (info) => info.getValue().length,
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
          placeholder="Search by GRN # or status…"
        />
      </Toolbar>

      <DataTable
        columns={columns}
        data={paged}
        isLoading={receiptsQuery.isLoading}
        isError={receiptsQuery.isError}
        errorMessage={getPurchaseErrorMessage(receiptsQuery.error)}
        emptyIcon={<ArrowsRightLeftIcon className="h-6 w-6" />}
        emptyTitle={search ? "No Goods Receipts match your search" : "No Goods Receipts yet"}
        emptyDescription={
          search
            ? "Try a different search term."
            : "Open a Confirmed or Partially Received Purchase Order to receive goods."
        }
        onRowClick={(grn) => router.push(`/goods-receipts/${grn.uuid}`)}
        getRowKey={(grn) => grn.uuid}
      />
      <Pagination page={page} pageSize={PAGE_SIZE} totalItems={filtered.length} onPageChange={setPage} />
    </div>
  );
}
