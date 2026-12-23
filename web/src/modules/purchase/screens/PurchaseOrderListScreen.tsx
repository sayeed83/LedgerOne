"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { createColumnHelper } from "@tanstack/react-table";
import {
  VendorStatus,
  type CurrencyResponseDto,
  type ProductResponseDto,
  type PurchaseOrderResponseDto,
} from "@ledgerone/shared-types";
import { Drawer, ErrorAlert, ListIcon, LoadingButton, Select, TextInput } from "@ledgerone/ui";
import * as accountingService from "@/services/accounting.service";
import * as inventoryService from "@/services/inventory.service";
import type { ApiError } from "@/services/api-client";
import { PageHeader } from "@/components/ui/PageHeader";
import { Toolbar } from "@/components/ui/Toolbar";
import { SearchBox } from "@/components/ui/SearchBox";
import { Pagination } from "@/components/ui/Pagination";
import { DataTable } from "@/components/data/DataTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useCurrentCompany } from "@/hooks/use-current-company";
import { CompanyContextBar } from "@/modules/sales/components/CompanyContextBar";
import { useCompanyWarehouses } from "@/modules/sales/hooks/use-sales-orders";
import { useVendorsByCompany } from "../hooks/use-vendors";
import { useCreatePurchaseOrder, usePurchaseOrdersByCompany } from "../hooks/use-purchase-orders";
import { getPurchaseErrorMessage } from "../utils/purchase-error-messages";

const PAGE_SIZE = 10;
const columnHelper = createColumnHelper<PurchaseOrderResponseDto>();

export function PurchaseOrderListScreen() {
  const { companyUuid } = useCurrentCompany();

  return (
    <div>
      <PageHeader
        title="Purchase Orders"
        description="Manage Vendor commitments, receipt/invoice progress (PO-003), and approval controls (Ch.56)."
      />
      <CompanyContextBar />

      {companyUuid && <PurchaseOrdersTable companyUuid={companyUuid} />}
    </div>
  );
}

function PurchaseOrdersTable({ companyUuid }: { companyUuid: string }) {
  const router = useRouter();
  const ordersQuery = usePurchaseOrdersByCompany(companyUuid);
  const createOrder = useCreatePurchaseOrder(companyUuid);
  const vendorsQuery = useVendorsByCompany(companyUuid);
  const warehousesQuery = useCompanyWarehouses(companyUuid);
  const productsQuery = useQuery<ProductResponseDto[], ApiError>({
    queryKey: ["inventory", "products", "for-select", companyUuid],
    queryFn: () => inventoryService.listProductsByCompany(companyUuid),
  });
  const currenciesQuery = useQuery<CurrencyResponseDto[], ApiError>({
    queryKey: ["accounting", "currencies", "for-select"],
    queryFn: () => accountingService.listCurrencies(),
  });

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const today = new Date().toISOString().slice(0, 10);
  const [orderNumber, setOrderNumber] = useState("");
  const [vendorUuid, setVendorUuid] = useState("");
  const [currencyUuid, setCurrencyUuid] = useState("");
  const [orderDate, setOrderDate] = useState(today);
  const [expectedDeliveryDate, setExpectedDeliveryDate] = useState(today);
  const [productUuid, setProductUuid] = useState("");
  const [warehouseUuid, setWarehouseUuid] = useState("");
  const [quantityOrdered, setQuantityOrdered] = useState("");
  const [unitPrice, setUnitPrice] = useState("");

  const activeVendorOptions = useMemo(
    () =>
      (vendorsQuery.data ?? [])
        .filter((v) => v.status === VendorStatus.Active)
        .map((v) => ({ value: v.uuid, label: v.name })),
    [vendorsQuery.data],
  );
  const currencyOptions = useMemo(
    () => (currenciesQuery.data ?? []).map((c) => ({ value: c.uuid, label: `${c.isoCode} — ${c.name}` })),
    [currenciesQuery.data],
  );
  const productOptions = useMemo(
    () => (productsQuery.data ?? []).map((p) => ({ value: p.uuid, label: `${p.productCode} — ${p.name}` })),
    [productsQuery.data],
  );
  const warehouseOptions = useMemo(
    () => (warehousesQuery.data ?? []).map((w) => ({ value: w.uuid, label: `${w.warehouseCode} — ${w.name}` })),
    [warehousesQuery.data],
  );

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
      columnHelper.accessor("orderNumber", { header: "PO #" }),
      columnHelper.accessor("status", {
        header: "Status",
        cell: (info) => <StatusBadge status={info.getValue()} />,
      }),
      columnHelper.accessor("orderDate", { header: "Order Date" }),
      columnHelper.accessor("expectedDeliveryDate", { header: "Expected Delivery" }),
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
          placeholder="Search by PO # or status…"
        />
        <LoadingButton size="sm" isLoading={false} onClick={() => setIsCreateOpen(true)}>
          New Purchase Order
        </LoadingButton>
      </Toolbar>

      <DataTable
        columns={columns}
        data={paged}
        isLoading={ordersQuery.isLoading}
        isError={ordersQuery.isError}
        errorMessage={getPurchaseErrorMessage(ordersQuery.error)}
        emptyIcon={<ListIcon className="h-6 w-6" />}
        emptyTitle={search ? "No Purchase Orders match your search" : "No Purchase Orders yet"}
        emptyDescription={
          search
            ? "Try a different search term."
            : "Convert an Approved Purchase Request or create a direct Purchase Order."
        }
        onRowClick={(order) => router.push(`/purchase-orders/${order.uuid}`)}
        getRowKey={(order) => order.uuid}
      />
      <Pagination page={page} pageSize={PAGE_SIZE} totalItems={filtered.length} onPageChange={setPage} />

      <Drawer
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="New Purchase Order"
        description="Direct Purchase Order for an Active/qualified Vendor (VEN-003). For controlled requisitions, convert an Approved Purchase Request (PO-001)."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            createOrder.mutate(
              {
                companyUuid,
                vendorUuid,
                orderNumber: orderNumber.trim(),
                currencyUuid,
                orderDate,
                expectedDeliveryDate,
                lines: [
                  {
                    productUuid,
                    warehouseUuid,
                    quantityOrdered: quantityOrdered.trim(),
                    unitPrice: unitPrice.trim(),
                  },
                ],
              },
              {
                onSuccess: (created) => {
                  setIsCreateOpen(false);
                  router.push(`/purchase-orders/${created.uuid}`);
                },
              },
            );
          }}
        >
          <ErrorAlert message={getPurchaseErrorMessage(createOrder.error)} />
          <TextInput
            label="PO Number"
            placeholder="PO-2027-001"
            value={orderNumber}
            onChange={(e) => setOrderNumber(e.target.value)}
            required
          />
          <Select
            label="Qualified Vendor"
            placeholder="Select Active Vendor"
            options={activeVendorOptions}
            value={vendorUuid}
            onChange={setVendorUuid}
          />
          <Select
            label="Currency"
            placeholder="Select Currency"
            options={currencyOptions}
            value={currencyUuid}
            onChange={setCurrencyUuid}
          />
          <TextInput
            label="Order Date"
            type="date"
            value={orderDate}
            onChange={(e) => setOrderDate(e.target.value)}
            required
          />
          <TextInput
            label="Expected Delivery Date"
            type="date"
            value={expectedDeliveryDate}
            onChange={(e) => setExpectedDeliveryDate(e.target.value)}
            required
          />
          <Select
            label="Product"
            placeholder="Select Product"
            options={productOptions}
            value={productUuid}
            onChange={setProductUuid}
          />
          <Select
            label="Destination Warehouse"
            placeholder="Select Warehouse"
            options={warehouseOptions}
            value={warehouseUuid}
            onChange={setWarehouseUuid}
          />
          <TextInput
            label="Quantity Ordered"
            value={quantityOrdered}
            onChange={(e) => setQuantityOrdered(e.target.value)}
            required
          />
          <TextInput label="Unit Price" value={unitPrice} onChange={(e) => setUnitPrice(e.target.value)} required />
          <LoadingButton
            type="submit"
            isLoading={createOrder.isPending}
            disabled={
              !orderNumber.trim() ||
              !vendorUuid ||
              !currencyUuid ||
              !productUuid ||
              !warehouseUuid ||
              !quantityOrdered.trim() ||
              !unitPrice.trim()
            }
            loadingLabel="Creating…"
            className="w-full"
          >
            Create Draft Purchase Order
          </LoadingButton>
        </form>
      </Drawer>
    </div>
  );
}
