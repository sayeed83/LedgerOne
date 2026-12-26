"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createColumnHelper } from "@tanstack/react-table";
import {
  ExportFormat,
  ExportTargetType,
  type ExecuteExportResultDto,
  type ExportLogResponseDto,
} from "@ledgerone/shared-types";
import { BarChartIcon, ErrorAlert, LoadingButton, Select } from "@ledgerone/ui";
import * as platformService from "@/services/platform.service";
import type { ApiError } from "@/services/api-client";
import { PageHeader } from "@/components/ui/PageHeader";
import { DataTable } from "@/components/data/DataTable";
import { CompanyContextBar } from "@/modules/sales/components/CompanyContextBar";
import { useCurrentCompany } from "@/hooks/use-current-company";

const columnHelper = createColumnHelper<ExportLogResponseDto>();

export function ExportsScreen() {
  const { companyUuid } = useCurrentCompany();
  return (
    <div>
      <PageHeader
        title="Data Exports"
        description="Permission-scoped, audited exports reconciling directly to authoritative source tables (Ch.89, EXP-001–EXP-003)."
      />
      <CompanyContextBar />
      {companyUuid && <ExportsPanel companyUuid={companyUuid} />}
    </div>
  );
}

function ExportsPanel({ companyUuid }: { companyUuid: string }) {
  const queryClient = useQueryClient();
  const [targetType, setTargetType] = useState<ExportTargetType>(ExportTargetType.Customers);
  const [format, setFormat] = useState<ExportFormat>(ExportFormat.Csv);
  const [lastExport, setLastExport] = useState<ExecuteExportResultDto | null>(null);

  const logsQuery = useQuery<ExportLogResponseDto[], ApiError>({
    queryKey: ["platform", "exports", companyUuid],
    queryFn: () => platformService.listExportLogs(companyUuid),
  });

  const exportMut = useMutation<ExecuteExportResultDto, ApiError, void>({
    mutationFn: () => platformService.executeExport({ companyUuid, targetType, format }),
    onSuccess: (res) => {
      setLastExport(res);
      void queryClient.invalidateQueries({ queryKey: ["platform", "exports", companyUuid] });
    },
  });

  const columns = useMemo(
    () => [
      columnHelper.accessor("createdAt", {
        header: "Exported At",
        cell: (i) => new Date(i.getValue()).toLocaleString(),
      }),
      columnHelper.accessor("targetType", { header: "Dataset" }),
      columnHelper.accessor("format", { header: "Format" }),
      columnHelper.accessor("rowCount", { header: "Rows" }),
      columnHelper.accessor("exportedByUserUuid", { header: "User UUID" }),
    ],
    [],
  );

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-surface-border light:border-light-surface-border bg-surface-card light:bg-light-surface-card p-5 shadow-sm">
        <h2 className="text-base font-semibold text-ink light:text-light-ink">Run Export</h2>
        {exportMut.error && <ErrorAlert message={exportMut.error.message} />}
        <div className="mt-3 flex flex-wrap items-end gap-4">
          <div className="w-60">
            <Select
              label="Dataset"
              value={targetType}
              onChange={(v) => setTargetType(v as ExportTargetType)}
              options={Object.values(ExportTargetType).map((t) => ({ value: t, label: t }))}
            />
          </div>
          <div className="w-40">
            <Select
              label="Format"
              value={format}
              onChange={(v) => setFormat(v as ExportFormat)}
              options={Object.values(ExportFormat).map((f) => ({ value: f, label: f }))}
            />
          </div>
          <LoadingButton isLoading={exportMut.isPending} onClick={() => exportMut.mutate()}>
            Generate Export
          </LoadingButton>
        </div>

        {lastExport && (
          <div className="mt-4">
            <div className="mb-1 text-xs font-medium text-ink-muted light:text-light-ink-muted">
              Generated {lastExport.log.rowCount} row(s) ({lastExport.contentType})
            </div>
            <pre className="max-h-64 overflow-auto rounded-md bg-surface-sunken border border-surface-border p-3 text-xs text-ink light:bg-slate-950 light:text-slate-100">
              {lastExport.payload}
            </pre>
          </div>
        )}
      </section>

      <DataTable
        columns={columns}
        data={logsQuery.data ?? []}
        isLoading={logsQuery.isLoading}
        isError={logsQuery.isError}
        errorMessage={logsQuery.error?.message ?? "Failed to load export logs."}
        getRowKey={(r) => r.uuid}
        emptyIcon={<BarChartIcon className="h-6 w-6" />}
        emptyTitle="No exports yet"
        emptyDescription="Every generated export is audited and recorded here."
      />
    </div>
  );
}
