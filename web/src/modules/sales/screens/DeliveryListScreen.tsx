"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createColumnHelper } from "@tanstack/react-table";
import type { DeliveryResponseDto } from "@ledgerone/shared-types";
import { ListIcon } from "@ledgerone/ui";
import { PageHeader } from "@/components/ui/PageHeader";
import { Toolbar } from "@/components/ui/Toolbar";
import { SearchBox } from "@/components/ui/SearchBox";
import { Pagination } from "@/components/ui/Pagination";
import { DataTable } from "@/components/data/DataTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useCurrentCompany } from "@/hooks/use-current-company";
import { CompanyContextBar } from "../components/CompanyContextBar";
import { useDeliveriesByCompany } from "../hooks/use-deliveries";
import { getSalesErrorMessage } from "../utils/sales-error-messages";

const PAGE_SIZE = 10;
const columnHelper = createColumnHelper<DeliveryResponseDto>();

export function DeliveryListScreen() {
  const { companyUuid } = useCurrentCompany();

  return (
    <div>
      <PageHeader
        title="Deliveries"
        description="Track prepared, dispatched, and delivered shipments (Ch.49). Prepare new Deliveries from a Confirmed Sales Order."
      />
      <CompanyContextBar />

      {companyUuid && <DeliveriesTable companyUuid={companyUuid} />}
    </div>
  );
}

function DeliveriesTable({ companyUuid }: { companyUuid: string }) {
  const router = useRouter();
  const deliveriesQuery = useDeliveriesByCompany(companyUuid);

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const items = deliveriesQuery.data ?? [];
    const term = search.trim().toLowerCase();
    if (!term) return items;
    return items.filter(
      (d) =>
        d.deliveryNumber.toLowerCase().includes(term) ||
        d.status.toLowerCase().includes(term) ||
        (d.trackingNumber ?? "").toLowerCase().includes(term),
    );
  }, [deliveriesQuery.data, search]);

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const columns = useMemo(
    () => [
      columnHelper.accessor("deliveryNumber", { header: "Delivery #" }),
      columnHelper.accessor("status", {
        header: "Status",
        cell: (info) => <StatusBadge status={info.getValue()} />,
      }),
      columnHelper.accessor("deliveryDate", { header: "Delivery Date" }),
      columnHelper.accessor("carrierName", { header: "Carrier", cell: (info) => info.getValue() ?? "—" }),
      columnHelper.accessor("trackingNumber", { header: "Tracking #", cell: (info) => info.getValue() ?? "—" }),
      columnHelper.accessor("lines", { header: "Lines", cell: (info) => info.getValue().length }),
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
          placeholder="Search by delivery #, status, or tracking #…"
        />
      </Toolbar>

      <DataTable
        columns={columns}
        data={paged}
        isLoading={deliveriesQuery.isLoading}
        isError={deliveriesQuery.isError}
        errorMessage={getSalesErrorMessage(deliveriesQuery.error)}
        emptyIcon={<ListIcon className="h-6 w-6" />}
        emptyTitle={search ? "No Deliveries match your search" : "No Deliveries yet"}
        emptyDescription={
          search ? "Try a different search term." : "Open a Confirmed Sales Order to prepare a Delivery."
        }
        onRowClick={(delivery) => router.push(`/deliveries/${delivery.uuid}`)}
        getRowKey={(delivery) => delivery.uuid}
      />
      <Pagination page={page} pageSize={PAGE_SIZE} totalItems={filtered.length} onPageChange={setPage} />
    </div>
  );
}
