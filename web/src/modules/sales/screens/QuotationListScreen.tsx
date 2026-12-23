"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createColumnHelper } from "@tanstack/react-table";
import type { QuotationResponseDto } from "@ledgerone/shared-types";
import { Drawer, ListIcon, LoadingButton, PlusIcon } from "@ledgerone/ui";
import { PageHeader } from "@/components/ui/PageHeader";
import { Toolbar } from "@/components/ui/Toolbar";
import { SearchBox } from "@/components/ui/SearchBox";
import { Pagination } from "@/components/ui/Pagination";
import { DataTable } from "@/components/data/DataTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useCurrentCompany } from "@/hooks/use-current-company";
import { CompanyContextBar } from "../components/CompanyContextBar";
import { QuotationForm } from "../components/QuotationForm";
import { useCreateQuotation, useQuotationsByCompany } from "../hooks/use-quotations";
import { getSalesErrorMessage } from "../utils/sales-error-messages";

const PAGE_SIZE = 10;
const columnHelper = createColumnHelper<QuotationResponseDto>();

export function QuotationListScreen() {
  const { companyUuid } = useCurrentCompany();

  return (
    <div>
      <PageHeader
        title="Quotations"
        description="Prepare, send, and track non-binding Customer offers (Ch.47)."
      />
      <CompanyContextBar />

      {companyUuid && <QuotationsTable companyUuid={companyUuid} />}
    </div>
  );
}

function QuotationsTable({ companyUuid }: { companyUuid: string }) {
  const router = useRouter();
  const quotationsQuery = useQuotationsByCompany(companyUuid);
  const createQuotation = useCreateQuotation(companyUuid);

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const filtered = useMemo(() => {
    const items = quotationsQuery.data ?? [];
    const term = search.trim().toLowerCase();
    if (!term) return items;
    return items.filter(
      (q) => q.quotationNumber.toLowerCase().includes(term) || q.status.toLowerCase().includes(term),
    );
  }, [quotationsQuery.data, search]);

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const columns = useMemo(
    () => [
      columnHelper.accessor("quotationNumber", { header: "Number" }),
      columnHelper.accessor("status", {
        header: "Status",
        cell: (info) => <StatusBadge status={info.getValue()} />,
      }),
      columnHelper.accessor("revisionNumber", { header: "Rev" }),
      columnHelper.accessor("quotationDate", { header: "Date" }),
      columnHelper.accessor("validUntil", { header: "Valid Until" }),
      columnHelper.accessor("lines", {
        header: "Lines",
        cell: (info) => info.getValue().length,
      }),
    ],
    [],
  );

  return (
    <div>
      <Toolbar
        actions={
          <LoadingButton
            isLoading={false}
            leadingIcon={<PlusIcon className="h-4 w-4" />}
            onClick={() => setIsCreateOpen(true)}
          >
            New Quotation
          </LoadingButton>
        }
      >
        <SearchBox
          value={search}
          onChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          placeholder="Search by number or status…"
        />
      </Toolbar>

      <DataTable
        columns={columns}
        data={paged}
        isLoading={quotationsQuery.isLoading}
        isError={quotationsQuery.isError}
        errorMessage={getSalesErrorMessage(quotationsQuery.error)}
        emptyIcon={<ListIcon className="h-6 w-6" />}
        emptyTitle={search ? "No Quotations match your search" : "No Quotations yet"}
        emptyDescription={search ? "Try a different search term." : "Create your first Quotation to get started."}
        emptyAction={
          !search && (
            <LoadingButton isLoading={false} onClick={() => setIsCreateOpen(true)}>
              New Quotation
            </LoadingButton>
          )
        }
        onRowClick={(quotation) => router.push(`/quotations/${quotation.uuid}`)}
        getRowKey={(quotation) => quotation.uuid}
      />
      <Pagination page={page} pageSize={PAGE_SIZE} totalItems={filtered.length} onPageChange={setPage} />

      <Drawer
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="New Quotation"
        description="Create a Draft Quotation for a Customer."
      >
        <QuotationForm
          companyUuid={companyUuid}
          submitLabel="Create Quotation"
          isSubmitting={createQuotation.isPending}
          serverError={getSalesErrorMessage(createQuotation.error)}
          onSubmit={(values) =>
            createQuotation.mutate(
              {
                companyUuid: values.companyUuid,
                customerUuid: values.customerUuid,
                quotationNumber: values.quotationNumber,
                currencyUuid: values.currencyUuid,
                quotationDate: values.quotationDate,
                validUntil: values.validUntil,
                notes: values.notes || null,
                lines: values.lines.map((line) => ({
                  productUuid: line.productUuid,
                  quantity: line.quantity,
                  isManualPrice: line.isManualPrice,
                  ...(line.isManualPrice
                    ? { unitPrice: line.unitPrice }
                    : { priceListUuid: line.priceListUuid || null }),
                  description: line.description || null,
                })),
              },
              {
                onSuccess: (created) => {
                  setIsCreateOpen(false);
                  router.push(`/quotations/${created.uuid}`);
                },
              },
            )
          }
        />
      </Drawer>
    </div>
  );
}
