"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createColumnHelper } from "@tanstack/react-table";
import type { SalesOrderResponseDto } from "@ledgerone/shared-types";
import { Drawer, ListIcon, LoadingButton, PlusIcon } from "@ledgerone/ui";
import { PageHeader } from "@/components/ui/PageHeader";
import { Toolbar } from "@/components/ui/Toolbar";
import { SearchBox } from "@/components/ui/SearchBox";
import { Pagination } from "@/components/ui/Pagination";
import { DataTable } from "@/components/data/DataTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useCurrentCompany } from "@/hooks/use-current-company";
import { CompanyContextBar } from "../components/CompanyContextBar";
import { SalesOrderForm } from "../components/SalesOrderForm";
import { useCreateSalesOrder, useSalesOrdersByCompany } from "../hooks/use-sales-orders";
import { getSalesErrorMessage } from "../utils/sales-error-messages";

const PAGE_SIZE = 10;
const columnHelper = createColumnHelper<SalesOrderResponseDto>();

export function SalesOrderListScreen() {
  const { companyUuid } = useCurrentCompany();

  return (
    <div>
      <PageHeader
        title="Sales Orders"
        description="Manage confirmed Customer orders, Stock reservations, and fulfillment progress (Ch.48)."
      />
      <CompanyContextBar />

      {companyUuid && <SalesOrdersTable companyUuid={companyUuid} />}
    </div>
  );
}

function SalesOrdersTable({ companyUuid }: { companyUuid: string }) {
  const router = useRouter();
  const ordersQuery = useSalesOrdersByCompany(companyUuid);
  const createOrder = useCreateSalesOrder(companyUuid);

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const filtered = useMemo(() => {
    const items = ordersQuery.data ?? [];
    const term = search.trim().toLowerCase();
    if (!term) return items;
    return items.filter(
      (o) => o.orderNumber.toLowerCase().includes(term) || o.status.toLowerCase().includes(term),
    );
  }, [ordersQuery.data, search]);

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const columns = useMemo(
    () => [
      columnHelper.accessor("orderNumber", { header: "Order #" }),
      columnHelper.accessor("status", {
        header: "Status",
        cell: (info) => <StatusBadge status={info.getValue()} />,
      }),
      columnHelper.accessor("orderDate", { header: "Order Date" }),
      columnHelper.accessor("requestedDeliveryDate", { header: "Delivery Date" }),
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
            New Sales Order
          </LoadingButton>
        }
      >
        <SearchBox
          value={search}
          onChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          placeholder="Search by order # or status…"
        />
      </Toolbar>

      <DataTable
        columns={columns}
        data={paged}
        isLoading={ordersQuery.isLoading}
        isError={ordersQuery.isError}
        errorMessage={getSalesErrorMessage(ordersQuery.error)}
        emptyIcon={<ListIcon className="h-6 w-6" />}
        emptyTitle={search ? "No Sales Orders match your search" : "No Sales Orders yet"}
        emptyDescription={search ? "Try a different search term." : "Create a Sales Order directly or convert an Accepted Quotation."}
        emptyAction={
          !search && (
            <LoadingButton isLoading={false} onClick={() => setIsCreateOpen(true)}>
              New Sales Order
            </LoadingButton>
          )
        }
        onRowClick={(order) => router.push(`/sales-orders/${order.uuid}`)}
        getRowKey={(order) => order.uuid}
      />
      <Pagination page={page} pageSize={PAGE_SIZE} totalItems={filtered.length} onPageChange={setPage} />

      <Drawer
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="New Sales Order"
        description="Create a Draft Sales Order."
      >
        <SalesOrderForm
          companyUuid={companyUuid}
          submitLabel="Create Sales Order"
          isSubmitting={createOrder.isPending}
          serverError={getSalesErrorMessage(createOrder.error)}
          onSubmit={(values) =>
            createOrder.mutate(
              {
                companyUuid: values.companyUuid,
                customerUuid: values.customerUuid,
                orderNumber: values.orderNumber,
                currencyUuid: values.currencyUuid,
                orderDate: values.orderDate,
                requestedDeliveryDate: values.requestedDeliveryDate,
                notes: values.notes || null,
                lines: values.lines.map((line) => ({
                  productUuid: line.productUuid,
                  warehouseUuid: line.warehouseUuid,
                  quantityOrdered: line.quantityOrdered,
                  unitPrice: line.unitPrice,
                  description: line.description || null,
                })),
              },
              {
                onSuccess: (created) => {
                  setIsCreateOpen(false);
                  router.push(`/sales-orders/${created.uuid}`);
                },
              },
            )
          }
        />
      </Drawer>
    </div>
  );
}
