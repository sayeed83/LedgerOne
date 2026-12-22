"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { createColumnHelper } from "@tanstack/react-table";
import type { CurrencyResponseDto, PriceListResponseDto } from "@ledgerone/shared-types";
import { CoinsIcon, Drawer, LoadingButton, PlusIcon } from "@ledgerone/ui";
import * as accountingService from "@/services/accounting.service";
import type { ApiError } from "@/services/api-client";
import { PageHeader } from "@/components/ui/PageHeader";
import { Toolbar } from "@/components/ui/Toolbar";
import { SearchBox } from "@/components/ui/SearchBox";
import { Pagination } from "@/components/ui/Pagination";
import { DataTable } from "@/components/data/DataTable";
import { useCurrentCompany } from "@/hooks/use-current-company";
import { CompanyContextBar } from "../components/CompanyContextBar";
import { PriceListForm } from "../components/PriceListForm";
import { usePriceListsByCompany } from "../hooks/use-price-lists";
import { useCreatePriceList } from "../hooks/use-price-list-mutations";
import { getSalesErrorMessage } from "../utils/sales-error-messages";

const PAGE_SIZE = 10;
const columnHelper = createColumnHelper<PriceListResponseDto>();

function formatDateTime(value: string): string {
  return new Date(value).toLocaleString();
}

export function PriceListListScreen() {
  const { companyUuid } = useCurrentCompany();

  return (
    <div>
      <PageHeader
        title="Price Lists"
        description="Manage Company selling prices with effective-dated quantity tiers (Ch.46)."
      />
      <CompanyContextBar />

      {companyUuid && <PriceListsTable companyUuid={companyUuid} />}
    </div>
  );
}

function PriceListsTable({ companyUuid }: { companyUuid: string }) {
  const router = useRouter();
  const priceListsQuery = usePriceListsByCompany(companyUuid);
  const createPriceList = useCreatePriceList(companyUuid);
  const currenciesQuery = useQuery<CurrencyResponseDto[], ApiError>({
    queryKey: ["accounting", "currencies", "for-select"],
    queryFn: () => accountingService.listCurrencies(),
  });

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const currencyByUuid = useMemo(() => {
    const map = new Map<string, CurrencyResponseDto>();
    for (const currency of currenciesQuery.data ?? []) {
      map.set(currency.uuid, currency);
    }
    return map;
  }, [currenciesQuery.data]);

  const filtered = useMemo(() => {
    const items = priceListsQuery.data ?? [];
    const term = search.trim().toLowerCase();
    if (!term) {
      return items;
    }
    return items.filter((item) => item.name.toLowerCase().includes(term));
  }, [priceListsQuery.data, search]);

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const columns = useMemo(
    () => [
      columnHelper.accessor("name", { header: "Name" }),
      columnHelper.accessor("currencyUuid", {
        header: "Currency",
        cell: (info) => {
          const currency = currencyByUuid.get(info.getValue());
          return currency ? `${currency.isoCode} — ${currency.name}` : info.getValue();
        },
      }),
      columnHelper.accessor("createdAt", { header: "Created At", cell: (info) => formatDateTime(info.getValue()) }),
      columnHelper.accessor("updatedAt", { header: "Updated At", cell: (info) => formatDateTime(info.getValue()) }),
    ],
    [currencyByUuid],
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
            New Price List
          </LoadingButton>
        }
      >
        <SearchBox
          value={search}
          onChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          placeholder="Search by name…"
        />
      </Toolbar>

      <DataTable
        columns={columns}
        data={paged}
        isLoading={priceListsQuery.isLoading}
        isError={priceListsQuery.isError}
        errorMessage={getSalesErrorMessage(priceListsQuery.error)}
        emptyIcon={<CoinsIcon className="h-6 w-6" />}
        emptyTitle={search ? "No Price Lists match your search" : "No Price Lists yet"}
        emptyDescription={search ? "Try a different search term." : "Create your first Price List to define selling prices."}
        emptyAction={
          !search && (
            <LoadingButton isLoading={false} onClick={() => setIsCreateOpen(true)}>
              New Price List
            </LoadingButton>
          )
        }
        onRowClick={(priceList) => router.push(`/price-lists/${priceList.uuid}`)}
        getRowKey={(priceList) => priceList.uuid}
      />
      <Pagination page={page} pageSize={PAGE_SIZE} totalItems={filtered.length} onPageChange={setPage} />

      <Drawer
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="New Price List"
        description="Create a Price List for this Company."
      >
        <PriceListForm
          companyUuid={companyUuid}
          submitLabel="Create Price List"
          isSubmitting={createPriceList.isPending}
          serverError={getSalesErrorMessage(createPriceList.error)}
          fieldErrors={createPriceList.error?.details}
          onSubmit={(values) =>
            createPriceList.mutate(values, {
              onSuccess: (created) => {
                setIsCreateOpen(false);
                router.push(`/price-lists/${created.uuid}`);
              },
            })
          }
        />
      </Drawer>
    </div>
  );
}
