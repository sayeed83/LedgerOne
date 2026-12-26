"use client";

import { useMemo, useState } from "react";
import { createColumnHelper } from "@tanstack/react-table";
import {
  KpiCadence,
  KpiMetricKey,
  KpiUnit,
  type KpiResponseDto,
} from "@ledgerone/shared-types";
import { BarChartIcon, Drawer, ErrorAlert, LoadingButton, Select, TextInput } from "@ledgerone/ui";
import { PageHeader } from "@/components/ui/PageHeader";
import { Toolbar } from "@/components/ui/Toolbar";
import { SearchBox } from "@/components/ui/SearchBox";
import { DataTable } from "@/components/data/DataTable";
import { useCurrentCompany } from "@/hooks/use-current-company";
import { CompanyContextBar } from "@/modules/sales/components/CompanyContextBar";
import { useCreateKpi, useKpisByCompany, useUpdateKpi } from "../hooks/use-reporting";
import { getReportingErrorMessage } from "../utils/reporting-error-messages";

const columnHelper = createColumnHelper<KpiResponseDto>();

export function KpiListScreen() {
  const { companyUuid } = useCurrentCompany();

  return (
    <div>
      <PageHeader
        title="KPI Tracker"
        description="Documented formulas (KPI-001), target thresholds (KPI-002), and calculation cadence (KPI-003, Ch.84)."
      />
      <CompanyContextBar />
      {companyUuid && <KpiTable companyUuid={companyUuid} />}
    </div>
  );
}

function KpiTable({ companyUuid }: { companyUuid: string }) {
  const kpisQuery = useKpisByCompany(companyUuid);
  const createKpi = useCreateKpi(companyUuid);
  const updateKpi = useUpdateKpi(companyUuid);

  const [search, setSearch] = useState("");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingKpi, setEditingKpi] = useState<KpiResponseDto | null>(null);

  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [formulaDescription, setFormulaDescription] = useState("");
  const [metricKey, setMetricKey] = useState<KpiMetricKey>(KpiMetricKey.NetRevenue);
  const [unit, setUnit] = useState<KpiUnit>(KpiUnit.Currency);
  const [targetValue, setTargetValue] = useState("");
  const [cadence, setCadence] = useState<KpiCadence>(KpiCadence.Monthly);

  const [editTarget, setEditTarget] = useState("");
  const [editCadence, setEditCadence] = useState<KpiCadence>(KpiCadence.Monthly);

  const filtered = useMemo(() => {
    const items = kpisQuery.data ?? [];
    const term = search.trim().toLowerCase();
    if (!term) return items;
    return items.filter(
      (k) =>
        k.code.toLowerCase().includes(term) ||
        k.name.toLowerCase().includes(term) ||
        k.metricKey.toLowerCase().includes(term),
    );
  }, [kpisQuery.data, search]);

  const columns = useMemo(
    () => [
      columnHelper.accessor("code", { header: "Code" }),
      columnHelper.accessor("name", { header: "KPI Name" }),
      columnHelper.accessor("metricKey", { header: "Metric" }),
      columnHelper.accessor("actualValue", { header: "Actual" }),
      columnHelper.accessor("targetValue", {
        header: "Target",
        cell: (info) => info.getValue() ?? "Baseline",
      }),
      columnHelper.accessor("variance", {
        header: "Variance",
        cell: (info) => info.getValue() ?? "—",
      }),
      columnHelper.accessor("onTarget", {
        header: "Status",
        cell: (info) => {
          const val = info.getValue();
          if (val === null) return <span className="text-xs text-ink-faint light:text-light-ink-faint">Baseline</span>;
          return (
            <span
              className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                val ? "bg-emerald-500/15 text-emerald-400 light:bg-emerald-50 light:text-emerald-700" : "bg-amber-500/15 text-amber-400 light:bg-amber-50 light:text-amber-700"
              }`}
            >
              {val ? "ON TARGET" : "BELOW TARGET"}
            </span>
          );
        },
      }),
      columnHelper.accessor("cadence", { header: "Cadence" }),
      columnHelper.display({
        id: "actions",
        header: "Actions",
        cell: ({ row }) => (
          <button
            type="button"
            className="text-xs font-medium text-primary-400 light:text-primary-600 hover:underline"
            onClick={() => {
              setEditingKpi(row.original);
              setEditTarget(row.original.targetValue ?? "");
              setEditCadence(row.original.cadence);
            }}
          >
            Edit Target
          </button>
        ),
      }),
    ],
    [],
  );

  return (
    <div className="space-y-4">
      {kpisQuery.error && <ErrorAlert message={getReportingErrorMessage(kpisQuery.error)} />}

      <Toolbar>
        <SearchBox value={search} onChange={setSearch} placeholder="Search KPIs..." />
        <button
          type="button"
          onClick={() => setIsCreateOpen(true)}
          className="rounded-lg bg-primary-500 px-3.5 py-2 text-sm font-medium text-white hover:bg-primary-600"
        >
          New KPI
        </button>
      </Toolbar>

      <DataTable
        columns={columns}
        data={filtered}
        isLoading={kpisQuery.isLoading}
        isError={kpisQuery.isError}
        errorMessage={getReportingErrorMessage(kpisQuery.error)}
        getRowKey={(k) => k.uuid}
        emptyIcon={<BarChartIcon className="h-8 w-8 text-ink-faint light:text-light-ink-faint" />}
        emptyTitle="No KPI definitions yet"
        emptyDescription="Create a KPI definition with a documented formula and optional target."
      />

      <Drawer isOpen={isCreateOpen} onClose={() => setIsCreateOpen(false)} title="Create KPI">
        <div className="space-y-4">
          {createKpi.error && <ErrorAlert message={getReportingErrorMessage(createKpi.error)} />}
          <TextInput label="KPI Code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="KPI_REV" />
          <TextInput label="KPI Name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Net Revenue" />
          <TextInput
            label="Formula Description (KPI-001)"
            value={formulaDescription}
            onChange={(e) => setFormulaDescription(e.target.value)}
            placeholder="Sum of posted Sales Invoices totalAmount."
          />
          <Select
            label="Metric Formula"
            value={metricKey}
            onChange={(value) => setMetricKey(value as KpiMetricKey)}
            options={Object.values(KpiMetricKey).map((key) => ({ value: key, label: key }))}
          />
          <Select
            label="Unit"
            value={unit}
            onChange={(value) => setUnit(value as KpiUnit)}
            options={Object.values(KpiUnit).map((u) => ({ value: u, label: u }))}
          />
          <TextInput
            label="Target Value (Optional for Baseline)"
            value={targetValue}
            onChange={(e) => setTargetValue(e.target.value)}
            placeholder="10000.00"
          />
          <Select
            label="Cadence (KPI-003)"
            value={cadence}
            onChange={(value) => setCadence(value as KpiCadence)}
            options={Object.values(KpiCadence).map((c) => ({ value: c, label: c }))}
          />
          <LoadingButton
            isLoading={createKpi.isPending}
            disabled={!code.trim() || !name.trim() || !formulaDescription.trim()}
            onClick={() => {
              createKpi.mutate(
                {
                  code,
                  name,
                  formulaDescription,
                  metricKey,
                  unit,
                  targetValue: targetValue.trim() || null,
                  cadence,
                },
                {
                  onSuccess: () => {
                    setIsCreateOpen(false);
                    setCode("");
                    setName("");
                    setFormulaDescription("");
                    setTargetValue("");
                  },
                },
              );
            }}
          >
            Create KPI
          </LoadingButton>
        </div>
      </Drawer>

      <Drawer
        isOpen={Boolean(editingKpi)}
        onClose={() => setEditingKpi(null)}
        title={editingKpi ? `Edit ${editingKpi.code}` : "Edit KPI"}
      >
        {editingKpi && (
          <div className="space-y-4">
            {updateKpi.error && <ErrorAlert message={getReportingErrorMessage(updateKpi.error)} />}
            <p className="text-sm text-ink-muted light:text-light-ink-muted">{editingKpi.formulaDescription}</p>
            <TextInput
              label="Target Value"
              value={editTarget}
              onChange={(e) => setEditTarget(e.target.value)}
              placeholder="Leave blank for baseline"
            />
            <Select
              label="Cadence"
              value={editCadence}
              onChange={(value) => setEditCadence(value as KpiCadence)}
              options={Object.values(KpiCadence).map((c) => ({ value: c, label: c }))}
            />
            <LoadingButton
              isLoading={updateKpi.isPending}
              onClick={() => {
                updateKpi.mutate(
                  {
                    kpiUuid: editingKpi.uuid,
                    payload: {
                      targetValue: editTarget.trim() || null,
                      cadence: editCadence,
                    },
                  },
                  {
                    onSuccess: () => setEditingKpi(null),
                  },
                );
              }}
            >
              Update KPI
            </LoadingButton>
          </div>
        )}
      </Drawer>
    </div>
  );
}
