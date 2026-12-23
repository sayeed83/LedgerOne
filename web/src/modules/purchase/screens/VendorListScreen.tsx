"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createColumnHelper } from "@tanstack/react-table";
import type { VendorResponseDto } from "@ledgerone/shared-types";
import { BuildingIcon, Drawer, ErrorAlert, LoadingButton, TextInput } from "@ledgerone/ui";
import { PageHeader } from "@/components/ui/PageHeader";
import { Toolbar } from "@/components/ui/Toolbar";
import { SearchBox } from "@/components/ui/SearchBox";
import { Pagination } from "@/components/ui/Pagination";
import { DataTable } from "@/components/data/DataTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useCurrentCompany } from "@/hooks/use-current-company";
import { CompanyContextBar } from "@/modules/sales/components/CompanyContextBar";
import { useCreateVendor, useVendorsByCompany } from "../hooks/use-vendors";
import { getPurchaseErrorMessage } from "../utils/purchase-error-messages";

const PAGE_SIZE = 10;
const columnHelper = createColumnHelper<VendorResponseDto>();

export function VendorListScreen() {
  const { companyUuid } = useCurrentCompany();

  return (
    <div>
      <PageHeader
        title="Vendors"
        description="Manage Suppliers, qualification status (VEN-003), payment terms, and restricted banking details (Ch.54)."
      />
      <CompanyContextBar />

      {companyUuid && <VendorsTable companyUuid={companyUuid} />}
    </div>
  );
}

function VendorsTable({ companyUuid }: { companyUuid: string }) {
  const router = useRouter();
  const vendorsQuery = useVendorsByCompany(companyUuid);
  const createVendor = useCreateVendor(companyUuid);

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [name, setName] = useState("");
  const [paymentTerms, setPaymentTerms] = useState("");
  const [city, setCity] = useState("");
  const [countryCode, setCountryCode] = useState("");

  const filtered = useMemo(() => {
    const items = vendorsQuery.data ?? [];
    const term = search.trim().toLowerCase();
    if (!term) return items;
    return items.filter(
      (v) =>
        v.name.toLowerCase().includes(term) ||
        v.status.toLowerCase().includes(term) ||
        (v.paymentTerms ?? "").toLowerCase().includes(term),
    );
  }, [vendorsQuery.data, search]);

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const columns = useMemo(
    () => [
      columnHelper.accessor("name", { header: "Vendor Name" }),
      columnHelper.accessor("status", {
        header: "Status",
        cell: (info) => <StatusBadge status={info.getValue()} />,
      }),
      columnHelper.accessor("paymentTerms", {
        header: "Payment Terms",
        cell: (info) => info.getValue() ?? "—",
      }),
      columnHelper.accessor("city", {
        header: "City",
        cell: (info) => info.getValue() ?? "—",
      }),
      columnHelper.accessor("bankingVerifiedAt", {
        header: "Banking",
        cell: (info) => (info.getValue() ? "Verified" : "Pending"),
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
          placeholder="Search by vendor name, terms, or status…"
        />
        <LoadingButton size="sm" isLoading={false} onClick={() => setIsCreateOpen(true)}>
          New Vendor
        </LoadingButton>
      </Toolbar>

      <DataTable
        columns={columns}
        data={paged}
        isLoading={vendorsQuery.isLoading}
        isError={vendorsQuery.isError}
        errorMessage={getPurchaseErrorMessage(vendorsQuery.error)}
        emptyIcon={<BuildingIcon className="h-6 w-6" />}
        emptyTitle={search ? "No Vendors match your search" : "No Vendors yet"}
        emptyDescription={search ? "Try a different search term." : "Create your first Prospect Vendor."}
        onRowClick={(vendor) => router.push(`/vendors/${vendor.uuid}`)}
        getRowKey={(vendor) => vendor.uuid}
      />
      <Pagination page={page} pageSize={PAGE_SIZE} totalItems={filtered.length} onPageChange={setPage} />

      <Drawer
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="New Vendor"
        description="Creates a Prospect Vendor. Qualify the Vendor to approve it for Purchase Orders (VEN-003)."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            createVendor.mutate(
              {
                companyUuid,
                name: name.trim(),
                paymentTerms: paymentTerms.trim() || null,
                city: city.trim() || null,
                countryCode: countryCode.trim().toUpperCase() || null,
              },
              {
                onSuccess: (created) => {
                  setIsCreateOpen(false);
                  setName("");
                  setPaymentTerms("");
                  setCity("");
                  setCountryCode("");
                  router.push(`/vendors/${created.uuid}`);
                },
              },
            );
          }}
        >
          <ErrorAlert message={getPurchaseErrorMessage(createVendor.error)} />
          <TextInput label="Vendor Name" value={name} onChange={(e) => setName(e.target.value)} required />
          <TextInput
            label="Payment Terms"
            placeholder="Net-45"
            value={paymentTerms}
            onChange={(e) => setPaymentTerms(e.target.value)}
          />
          <TextInput label="City" value={city} onChange={(e) => setCity(e.target.value)} />
          <TextInput
            label="Country Code (ISO 2-letter)"
            placeholder="IN"
            maxLength={2}
            value={countryCode}
            onChange={(e) => setCountryCode(e.target.value)}
          />
          <LoadingButton
            type="submit"
            isLoading={createVendor.isPending}
            disabled={!name.trim()}
            loadingLabel="Creating…"
            className="w-full"
          >
            Create Prospect Vendor
          </LoadingButton>
        </form>
      </Drawer>
    </div>
  );
}
