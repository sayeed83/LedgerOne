"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { createColumnHelper } from "@tanstack/react-table";
import {
  CurrencyStatus,
  OpportunityStage,
  type CurrencyResponseDto,
  type OpportunityResponseDto,
} from "@ledgerone/shared-types";
import {
  BarChartIcon,
  Card,
  CardContent,
  Drawer,
  ErrorAlert,
  LoadingButton,
  Select,
  TextInput,
} from "@ledgerone/ui";
import * as accountingService from "@/services/accounting.service";
import type { ApiError } from "@/services/api-client";
import { PageHeader } from "@/components/ui/PageHeader";
import { Toolbar } from "@/components/ui/Toolbar";
import { SearchBox } from "@/components/ui/SearchBox";
import { Pagination } from "@/components/ui/Pagination";
import { DataTable } from "@/components/data/DataTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useCurrentCompany } from "@/hooks/use-current-company";
import { CompanyContextBar } from "@/modules/sales/components/CompanyContextBar";
import { useCreateOpportunity, useOpportunitiesByCompany } from "../hooks/use-opportunities";
import { getCrmErrorMessage } from "../utils/crm-error-messages";

const PAGE_SIZE = 10;
const columnHelper = createColumnHelper<OpportunityResponseDto>();

export function OpportunityListScreen() {
  const { companyUuid } = useCurrentCompany();

  return (
    <div>
      <PageHeader
        title="Opportunities"
        description="Track qualified sales pipeline deals, probability-weighted forecasts, and Won/Lost outcomes (Ch.72, OPP-001–OPP-004)."
      />
      <CompanyContextBar />
      {companyUuid && <OpportunitiesTable companyUuid={companyUuid} />}
    </div>
  );
}

function OpportunitiesTable({ companyUuid }: { companyUuid: string }) {
  const router = useRouter();
  const opportunitiesQuery = useOpportunitiesByCompany(companyUuid);
  const createOpportunity = useCreateOpportunity(companyUuid);

  const currenciesQuery = useQuery<CurrencyResponseDto[], ApiError>({
    queryKey: ["accounting", "currencies", "for-opportunity-select"],
    queryFn: () => accountingService.listCurrencies(CurrencyStatus.Active),
  });

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [currencyUuid, setCurrencyUuid] = useState("");
  const [estimatedValue, setEstimatedValue] = useState("");
  const [expectedCloseDate, setExpectedCloseDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return d.toISOString().slice(0, 10);
  });
  const [notes, setNotes] = useState("");

  const currencyOptions = useMemo(
    () => (currenciesQuery.data ?? []).map((c) => ({ value: c.uuid, label: `${c.isoCode} — ${c.name}` })),
    [currenciesQuery.data],
  );

  const items = useMemo(() => opportunitiesQuery.data ?? [], [opportunitiesQuery.data]);
  const openItems = useMemo(
    () => items.filter((o) => o.stage !== OpportunityStage.Won && o.stage !== OpportunityStage.Lost),
    [items],
  );
  const totalPipeline = useMemo(
    () => openItems.reduce((sum, o) => sum + Number(o.estimatedValue), 0).toFixed(2),
    [openItems],
  );
  const weightedForecast = useMemo(
    () => openItems.reduce((sum, o) => sum + Number(o.weightedValue), 0).toFixed(2),
    [openItems],
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return items;
    return items.filter(
      (o) =>
        o.title.toLowerCase().includes(term) ||
        o.stage.toLowerCase().includes(term) ||
        (o.lossReason ?? "").toLowerCase().includes(term),
    );
  }, [items, search]);

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const columns = useMemo(
    () => [
      columnHelper.accessor("title", { header: "Title" }),
      columnHelper.accessor("stage", {
        header: "Stage",
        cell: (info) => <StatusBadge status={info.getValue()} />,
      }),
      columnHelper.accessor("estimatedValue", { header: "Est. Value" }),
      columnHelper.accessor("probabilityPercent", {
        header: "Prob. %",
        cell: (info) => `${info.getValue()}%`,
      }),
      columnHelper.accessor("weightedValue", { header: "Weighted Forecast" }),
      columnHelper.accessor("expectedCloseDate", { header: "Close Date" }),
    ],
    [],
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs font-medium uppercase tracking-wide text-ink-muted light:text-light-ink-muted">
              Open Deals
            </p>
            <p className="mt-1 text-2xl font-semibold text-ink light:text-light-ink">{openItems.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs font-medium uppercase tracking-wide text-ink-muted light:text-light-ink-muted">
              Open Pipeline Value
            </p>
            <p className="mt-1 text-2xl font-semibold text-ink light:text-light-ink">{totalPipeline}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs font-medium uppercase tracking-wide text-ink-muted light:text-light-ink-muted">
              Weighted Forecast (OPP-002)
            </p>
            <p className="mt-1 text-2xl font-semibold text-ink light:text-light-ink">{weightedForecast}</p>
          </CardContent>
        </Card>
      </div>

      <Toolbar>
        <SearchBox
          value={search}
          onChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          placeholder="Search by title, stage, or loss reason…"
        />
        <LoadingButton size="sm" isLoading={false} onClick={() => setIsCreateOpen(true)}>
          Add Opportunity
        </LoadingButton>
      </Toolbar>

      <DataTable
        columns={columns}
        data={paged}
        isLoading={opportunitiesQuery.isLoading}
        isError={opportunitiesQuery.isError}
        errorMessage={getCrmErrorMessage(opportunitiesQuery.error)}
        emptyIcon={<BarChartIcon className="h-6 w-6" />}
        emptyTitle={search ? "No Opportunities match your search" : "No Opportunities yet"}
        emptyDescription={
          search
            ? "Try a different search term."
            : "Create an Opportunity directly or convert a Qualified Lead."
        }
        onRowClick={(opp) => router.push(`/opportunities/${opp.uuid}`)}
        getRowKey={(opp) => opp.uuid}
      />
      <Pagination page={page} pageSize={PAGE_SIZE} totalItems={filtered.length} onPageChange={setPage} />

      <Drawer
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Add Opportunity"
        description="Estimated value must be positive and expected close date cannot be in the past (OPP-001, Ch.72.8)."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            createOpportunity.mutate(
              {
                companyUuid,
                title: title.trim(),
                currencyUuid,
                estimatedValue: estimatedValue.trim(),
                expectedCloseDate,
                notes: notes.trim() || null,
              },
              {
                onSuccess: (created) => {
                  setIsCreateOpen(false);
                  router.push(`/opportunities/${created.uuid}`);
                },
              },
            );
          }}
        >
          <ErrorAlert message={getCrmErrorMessage(createOpportunity.error)} />
          <TextInput
            label="Title"
            placeholder="Regional Hardware Store"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
          <Select
            label="Currency"
            placeholder="Select currency"
            options={currencyOptions}
            value={currencyUuid}
            onChange={setCurrencyUuid}
          />
          <TextInput
            label="Estimated Value"
            placeholder="50000"
            value={estimatedValue}
            onChange={(e) => setEstimatedValue(e.target.value)}
            required
          />
          <TextInput
            label="Expected Close Date"
            type="date"
            value={expectedCloseDate}
            onChange={(e) => setExpectedCloseDate(e.target.value)}
            required
          />
          <TextInput
            label="Notes"
            placeholder="Optional context"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
          <LoadingButton
            type="submit"
            isLoading={createOpportunity.isPending}
            disabled={!title.trim() || !currencyUuid || !estimatedValue.trim() || !expectedCloseDate}
            loadingLabel="Creating…"
            className="w-full"
          >
            Create Opportunity
          </LoadingButton>
        </form>
      </Drawer>
    </div>
  );
}
