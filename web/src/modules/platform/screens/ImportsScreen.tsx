"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createColumnHelper } from "@tanstack/react-table";
import { ImportTargetType, type ImportJobResponseDto } from "@ledgerone/shared-types";
import { Drawer, ErrorAlert, LayersIcon, LoadingButton, Select, TextInput } from "@ledgerone/ui";
import * as platformService from "@/services/platform.service";
import type { ApiError } from "@/services/api-client";
import { PageHeader } from "@/components/ui/PageHeader";
import { Toolbar } from "@/components/ui/Toolbar";
import { DataTable } from "@/components/data/DataTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { CompanyContextBar } from "@/modules/sales/components/CompanyContextBar";
import { useCurrentCompany } from "@/hooks/use-current-company";

const columnHelper = createColumnHelper<ImportJobResponseDto>();

export function ImportsScreen() {
  const { companyUuid } = useCurrentCompany();
  return (
    <div>
      <PageHeader
        title="Bulk Imports"
        description="Validated bulk import jobs with partial-success error reporting and full audit logging (Ch.88, IMP-001–IMP-003)."
      />
      <CompanyContextBar />
      {companyUuid && <ImportsTable companyUuid={companyUuid} />}
    </div>
  );
}

function ImportsTable({ companyUuid }: { companyUuid: string }) {
  const queryClient = useQueryClient();
  const query = useQuery<ImportJobResponseDto[], ApiError>({
    queryKey: ["platform", "imports", companyUuid],
    queryFn: () => platformService.listImportJobs(companyUuid),
  });

  const [isOpen, setIsOpen] = useState(false);
  const [targetType, setTargetType] = useState<ImportTargetType>(ImportTargetType.Product);
  const [fileName, setFileName] = useState("batch.json");
  const [rowsJson, setRowsJson] = useState('[{"productCode":"P-100","name":"Sample Item"}]');
  const [parseError, setParseError] = useState<string | null>(null);

  const runMut = useMutation<ImportJobResponseDto, ApiError, Array<Record<string, unknown>>>({
    mutationFn: (rows) =>
      platformService.runImportJob({ companyUuid, targetType, fileName, rows }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["platform", "imports", companyUuid] });
      setIsOpen(false);
      setParseError(null);
    },
  });

  const columns = useMemo(
    () => [
      columnHelper.accessor("createdAt", {
        header: "Run At",
        cell: (i) => new Date(i.getValue()).toLocaleString(),
      }),
      columnHelper.accessor("targetType", { header: "Target" }),
      columnHelper.accessor("fileName", { header: "Source File" }),
      columnHelper.accessor("totalRows", { header: "Total" }),
      columnHelper.accessor("successRows", { header: "Succeeded" }),
      columnHelper.accessor("failedRows", { header: "Failed" }),
      columnHelper.accessor("status", {
        header: "Status",
        cell: (i) => <StatusBadge status={i.getValue()} />,
      }),
    ],
    [],
  );

  return (
    <div className="space-y-4">
      <Toolbar>
        <div />
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="rounded-lg bg-primary-500 px-3.5 py-2 text-sm font-medium text-white hover:bg-primary-600"
        >
          Run Import Job
        </button>
      </Toolbar>
      <DataTable
        columns={columns}
        data={query.data ?? []}
        isLoading={query.isLoading}
        isError={query.isError}
        errorMessage={query.error?.message ?? "Failed to load import jobs."}
        getRowKey={(r) => r.uuid}
        emptyIcon={<LayersIcon className="h-6 w-6" />}
        emptyTitle="No import jobs yet"
        emptyDescription="Validate and run bulk imports for Products, Customers, Vendors, or Opening Balances."
      />
      <Drawer isOpen={isOpen} onClose={() => setIsOpen(false)} title="Run Bulk Import">
        <div className="space-y-3">
          {(parseError || runMut.error) && (
            <ErrorAlert message={parseError ?? runMut.error?.message ?? "Import failed."} />
          )}
          <Select
            label="Target Type"
            value={targetType}
            onChange={(value) => setTargetType(value as ImportTargetType)}
            options={Object.values(ImportTargetType).map((t) => ({ value: t, label: t }))}
          />
          <TextInput label="Source File Name" value={fileName} onChange={(e) => setFileName(e.target.value)} />
          <div>
            <label className="mb-1 block text-sm font-medium text-ink light:text-light-ink">Rows (JSON Array)</label>
            <textarea
              className="w-full rounded-md border border-surface-borderStrong bg-surface-sunken p-2 font-mono text-xs text-ink light:border-light-surface-borderStrong light:bg-light-surface-sunken light:text-light-ink"
              rows={6}
              value={rowsJson}
              onChange={(e) => setRowsJson(e.target.value)}
            />
          </div>
          <LoadingButton
            isLoading={runMut.isPending}
            onClick={() => {
              try {
                const parsed = JSON.parse(rowsJson);
                if (!Array.isArray(parsed)) {
                  setParseError("Rows must be a JSON array.");
                  return;
                }
                setParseError(null);
                runMut.mutate(parsed as Array<Record<string, unknown>>);
              } catch {
                setParseError("Invalid JSON syntax.");
              }
            }}
          >
            Validate & Import
          </LoadingButton>
        </div>
      </Drawer>
    </div>
  );
}
