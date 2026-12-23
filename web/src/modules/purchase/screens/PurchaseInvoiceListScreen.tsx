"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createColumnHelper } from "@tanstack/react-table";
import type { PurchaseInvoiceResponseDto } from "@ledgerone/shared-types";
import { BookOpenIcon } from "@ledgerone/ui";
import { PageHeader } from "@/components/ui/PageHeader";
import { Toolbar } from "@/components/ui/Toolbar";
import { SearchBox } from "@/components/ui/SearchBox";
import { Pagination } from "@/components/ui/Pagination";
import { DataTable } from "@/components/data/DataTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useCurrentCompany } from "@/hooks/use-current-company";
import { CompanyContextBar } from "@/modules/sales/components/CompanyContextBar";
import { usePurchaseInvoicesByCompany } from "../hooks/use-purchase-invoices";
import { getPurchaseErrorMessage } from "../utils/purchase-error-messages";

const PAGE_SIZE = 10;
const columnHelper = createColumnHelper<PurchaseInvoiceResponseDto>();

export function PurchaseInvoiceListScreen() {
  const { companyUuid } = useCurrentCompany();

  return (
    <div>
      <PageHeader
        title="Purchase Invoices"
        description="Vendor bills with three-way matching (PO-004, PIV-001) and Accounts Payable posting (Ch.58)."
      />
      <CompanyContextBar />

      {companyUuid && <PurchaseInvoicesTable companyUuid={companyUuid} />}
    </div>
  );
}

function PurchaseInvoicesTable({ companyUuid }: { companyUuid: string }) {
  const router = useRouter();
  const invoicesQuery = usePurchaseInvoicesByCompany(companyUuid);

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const items = invoicesQuery.data ?? [];
    const term = search.trim().toLowerCase();
    if (!term) return items;
    return items.filter(
      (i) => i.invoiceNumber.toLowerCase().includes(term) || i.status.toLowerCase().includes(term),
    );
  }, [invoicesQuery.data, search]);

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const columns = useMemo(
    () => [
      columnHelper.accessor("invoiceNumber", { header: "Bill #" }),
      columnHelper.accessor("status", {
        header: "Status",
        cell: (info) => <StatusBadge status={info.getValue()} />,
      }),
      columnHelper.accessor("postingDate", { header: "Posting Date" }),
      columnHelper.accessor("dueDate", { header: "Due Date" }),
      columnHelper.accessor("subtotalAmount", { header: "Subtotal" }),
      columnHelper.accessor("taxAmount", { header: "Tax" }),
      columnHelper.accessor("totalAmount", { header: "Total" }),
      columnHelper.accessor("paidAmount", { header: "Paid" }),
      columnHelper.accessor("debitedAmount", { header: "Debited" }),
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
          placeholder="Search by bill # or status…"
        />
      </Toolbar>

      <DataTable
        columns={columns}
        data={paged}
        isLoading={invoicesQuery.isLoading}
        isError={invoicesQuery.isError}
        errorMessage={getPurchaseErrorMessage(invoicesQuery.error)}
        emptyIcon={<BookOpenIcon className="h-6 w-6" />}
        emptyTitle={search ? "No Purchase Invoices match your search" : "No Purchase Invoices yet"}
        emptyDescription={
          search
            ? "Try a different search term."
            : "Open a Confirmed or Received Purchase Order to record a Purchase Invoice."
        }
        onRowClick={(inv) => router.push(`/purchase-invoices/${inv.uuid}`)}
        getRowKey={(inv) => inv.uuid}
      />
      <Pagination page={page} pageSize={PAGE_SIZE} totalItems={filtered.length} onPageChange={setPage} />
    </div>
  );
}
