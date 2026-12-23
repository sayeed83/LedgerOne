"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { createColumnHelper } from "@tanstack/react-table";
import type { ProductResponseDto, PurchaseRequestResponseDto } from "@ledgerone/shared-types";
import { BookOpenIcon, Drawer, ErrorAlert, LoadingButton, Select, TextInput } from "@ledgerone/ui";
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
import { useCreatePurchaseRequest, usePurchaseRequestsByCompany } from "../hooks/use-purchase-requests";
import { getPurchaseErrorMessage } from "../utils/purchase-error-messages";

const PAGE_SIZE = 10;
const columnHelper = createColumnHelper<PurchaseRequestResponseDto>();

export function PurchaseRequestListScreen() {
  const { companyUuid } = useCurrentCompany();

  return (
    <div>
      <PageHeader
        title="Purchase Requests"
        description="Internal procurement requisitions and approval workflow prior to Purchase Orders (Ch.55)."
      />
      <CompanyContextBar />

      {companyUuid && <PurchaseRequestsTable companyUuid={companyUuid} />}
    </div>
  );
}

function PurchaseRequestsTable({ companyUuid }: { companyUuid: string }) {
  const router = useRouter();
  const requestsQuery = usePurchaseRequestsByCompany(companyUuid);
  const createRequest = useCreatePurchaseRequest(companyUuid);
  const productsQuery = useQuery<ProductResponseDto[], ApiError>({
    queryKey: ["inventory", "products", "for-select", companyUuid],
    queryFn: () => inventoryService.listProductsByCompany(companyUuid),
  });

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [requestNumber, setRequestNumber] = useState("");
  const [requestDate, setRequestDate] = useState(new Date().toISOString().slice(0, 10));
  const [neededByDate, setNeededByDate] = useState("");
  const [justification, setJustification] = useState("");
  const [productUuid, setProductUuid] = useState("");
  const [description, setDescription] = useState("");
  const [quantity, setQuantity] = useState("");
  const [estimatedUnitPrice, setEstimatedUnitPrice] = useState("");

  const productOptions = useMemo(
    () => (productsQuery.data ?? []).map((p) => ({ value: p.uuid, label: `${p.productCode} — ${p.name}` })),
    [productsQuery.data],
  );

  const filtered = useMemo(() => {
    const items = requestsQuery.data ?? [];
    const term = search.trim().toLowerCase();
    if (!term) return items;
    return items.filter(
      (r) =>
        r.requestNumber.toLowerCase().includes(term) ||
        r.status.toLowerCase().includes(term) ||
        (r.justification ?? "").toLowerCase().includes(term),
    );
  }, [requestsQuery.data, search]);

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const columns = useMemo(
    () => [
      columnHelper.accessor("requestNumber", { header: "Request #" }),
      columnHelper.accessor("status", {
        header: "Status",
        cell: (info) => <StatusBadge status={info.getValue()} />,
      }),
      columnHelper.accessor("requestDate", { header: "Request Date" }),
      columnHelper.accessor("neededByDate", {
        header: "Needed By",
        cell: (info) => info.getValue() ?? "—",
      }),
      columnHelper.accessor("justification", {
        header: "Justification",
        cell: (info) => info.getValue() ?? "—",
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
          placeholder="Search by request #, justification, or status…"
        />
        <LoadingButton size="sm" isLoading={false} onClick={() => setIsCreateOpen(true)}>
          New Request
        </LoadingButton>
      </Toolbar>

      <DataTable
        columns={columns}
        data={paged}
        isLoading={requestsQuery.isLoading}
        isError={requestsQuery.isError}
        errorMessage={getPurchaseErrorMessage(requestsQuery.error)}
        emptyIcon={<BookOpenIcon className="h-6 w-6" />}
        emptyTitle={search ? "No Purchase Requests match your search" : "No Purchase Requests yet"}
        emptyDescription={search ? "Try a different search term." : "Create a Draft Purchase Request to begin procurement."}
        onRowClick={(pr) => router.push(`/purchase-requests/${pr.uuid}`)}
        getRowKey={(pr) => pr.uuid}
      />
      <Pagination page={page} pageSize={PAGE_SIZE} totalItems={filtered.length} onPageChange={setPage} />

      <Drawer
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="New Purchase Request"
        description="Specify a Product or service description and quantity > 0 (Ch.55.8)."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            createRequest.mutate(
              {
                companyUuid,
                requestNumber: requestNumber.trim(),
                requestDate,
                neededByDate: neededByDate || null,
                justification: justification.trim() || null,
                lines: [
                  {
                    productUuid: productUuid || null,
                    description: description.trim() || null,
                    quantity: quantity.trim(),
                    estimatedUnitPrice: estimatedUnitPrice.trim() || null,
                  },
                ],
              },
              {
                onSuccess: (created) => {
                  setIsCreateOpen(false);
                  router.push(`/purchase-requests/${created.uuid}`);
                },
              },
            );
          }}
        >
          <ErrorAlert message={getPurchaseErrorMessage(createRequest.error)} />
          <TextInput
            label="Request Number"
            placeholder="PRQ-2027-001"
            value={requestNumber}
            onChange={(e) => setRequestNumber(e.target.value)}
            required
          />
          <TextInput
            label="Request Date"
            type="date"
            value={requestDate}
            onChange={(e) => setRequestDate(e.target.value)}
            required
          />
          <TextInput
            label="Needed By Date (optional)"
            type="date"
            value={neededByDate}
            onChange={(e) => setNeededByDate(e.target.value)}
          />
          <Select
            label="Product (optional for services)"
            placeholder="Select Product"
            options={productOptions}
            value={productUuid}
            onChange={setProductUuid}
          />
          <TextInput
            label="Description (required if no Product)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <TextInput label="Quantity" value={quantity} onChange={(e) => setQuantity(e.target.value)} required />
          <TextInput
            label="Estimated Unit Price (optional)"
            value={estimatedUnitPrice}
            onChange={(e) => setEstimatedUnitPrice(e.target.value)}
          />
          <TextInput
            label="Justification (optional)"
            value={justification}
            onChange={(e) => setJustification(e.target.value)}
          />
          <LoadingButton
            type="submit"
            isLoading={createRequest.isPending}
            disabled={!requestNumber.trim() || !quantity.trim() || (!productUuid && !description.trim())}
            loadingLabel="Creating…"
            className="w-full"
          >
            Create Draft Request
          </LoadingButton>
        </form>
      </Drawer>
    </div>
  );
}
