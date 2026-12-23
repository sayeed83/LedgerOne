"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createColumnHelper } from "@tanstack/react-table";
import type { InvoiceResponseDto } from "@ledgerone/shared-types";
import { BookOpenIcon } from "@ledgerone/ui";
import { PageHeader } from "@/components/ui/PageHeader";
import { Toolbar } from "@/components/ui/Toolbar";
import { SearchBox } from "@/components/ui/SearchBox";
import { Pagination } from "@/components/ui/Pagination";
import { DataTable } from "@/components/data/DataTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useCurrentCompany } from "@/hooks/use-current-company";
import { CompanyContextBar } from "../components/CompanyContextBar";
import { useInvoicesByCompany } from "../hooks/use-invoices";
import { getSalesErrorMessage } from "../utils/sales-error-messages";

const PAGE_SIZE = 10;
const columnHelper = createColumnHelper<InvoiceResponseDto>();

export function InvoiceListScreen() {
  const { companyUuid } = useCurrentCompany();

  return (
    <div>
      <PageHeader
        title="Invoices"
        description="Track Draft and Posted Sales Invoices with Accounts Receivable journal references (Ch.50)."
      />
      <CompanyContextBar />

      {companyUuid && <InvoicesTable companyUuid={companyUuid} />}
    </div>
  );
}

function InvoicesTable({ companyUuid }: { companyUuid: string }) {
  const router = useRouter();
  const invoicesQuery = useInvoicesByCompany(companyUuid);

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
      columnHelper.accessor("invoiceNumber", { header: "Invoice #" }),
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
      columnHelper.accessor("creditedAmount", { header: "Credited" }),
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
          placeholder="Search by invoice # or status…"
        />
      </Toolbar>

      <DataTable
        columns={columns}
        data={paged}
        isLoading={invoicesQuery.isLoading}
        isError={invoicesQuery.isError}
        errorMessage={getSalesErrorMessage(invoicesQuery.error)}
        emptyIcon={<BookOpenIcon className="h-6 w-6" />}
        emptyTitle={search ? "No Invoices match your search" : "No Invoices yet"}
        emptyDescription={
          search ? "Try a different search term." : "Open a Confirmed or Delivered Sales Order to create an Invoice."
        }
        onRowClick={(invoice) => router.push(`/invoices/${invoice.uuid}`)}
        getRowKey={(invoice) => invoice.uuid}
      />
      <Pagination page={page} pageSize={PAGE_SIZE} totalItems={filtered.length} onPageChange={setPage} />
    </div>
  );
}
