"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createColumnHelper } from "@tanstack/react-table";
import {
  ApiIntegrationStatus,
  type ApiIntegrationResponseDto,
} from "@ledgerone/shared-types";
import { Drawer, ErrorAlert, KeyIcon, LoadingButton, TextInput } from "@ledgerone/ui";
import * as platformService from "@/services/platform.service";
import type { ApiError } from "@/services/api-client";
import { PageHeader } from "@/components/ui/PageHeader";
import { Toolbar } from "@/components/ui/Toolbar";
import { DataTable } from "@/components/data/DataTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { CompanyContextBar } from "@/modules/sales/components/CompanyContextBar";
import { useCurrentCompany } from "@/hooks/use-current-company";

const columnHelper = createColumnHelper<ApiIntegrationResponseDto>();

export function ApiIntegrationsScreen() {
  const { companyUuid } = useCurrentCompany();
  return (
    <div>
      <PageHeader
        title="API Integrations"
        description="Explicitly scoped external integrations with one-time hashed secrets and immediate revocation (Ch.90, API-001–API-003)."
      />
      <CompanyContextBar />
      {companyUuid && <IntegrationsPanel companyUuid={companyUuid} />}
    </div>
  );
}

function IntegrationsPanel({ companyUuid }: { companyUuid: string }) {
  const queryClient = useQueryClient();
  const query = useQuery<ApiIntegrationResponseDto[], ApiError>({
    queryKey: ["platform", "api-integrations", companyUuid],
    queryFn: () => platformService.listApiIntegrations(companyUuid),
  });

  const [isOpen, setIsOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [scopesInput, setScopesInput] = useState("sales.sales_order.create, inventory.stock.view");
  const [oneTimeSecret, setOneTimeSecret] = useState<string | null>(null);

  const createMut = useMutation<ApiIntegrationResponseDto, ApiError, void>({
    mutationFn: () =>
      platformService.createApiIntegration({
        companyUuid,
        name,
        description: description.trim() || null,
        requestedScopes: scopesInput
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["platform", "api-integrations", companyUuid],
      });
      setIsOpen(false);
      setName("");
      setDescription("");
    },
  });

  const authorizeMut = useMutation<ApiIntegrationResponseDto, ApiError, ApiIntegrationResponseDto>({
    mutationFn: (integration) =>
      platformService.authorizeApiIntegration(integration.uuid, integration.grantedScopes),
    onSuccess: (res) => {
      if (res.oneTimeClientSecret) setOneTimeSecret(res.oneTimeClientSecret);
      void queryClient.invalidateQueries({
        queryKey: ["platform", "api-integrations", companyUuid],
      });
    },
  });

  const revokeMut = useMutation<ApiIntegrationResponseDto, ApiError, string>({
    mutationFn: (uuid) => platformService.revokeApiIntegration(uuid, "Revoked from Platform UI"),
    onSuccess: () =>
      void queryClient.invalidateQueries({
        queryKey: ["platform", "api-integrations", companyUuid],
      }),
  });

  const columns = useMemo(
    () => [
      columnHelper.accessor("name", { header: "Integration" }),
      columnHelper.accessor("clientId", { header: "Client ID" }),
      columnHelper.accessor("grantedScopes", {
        header: "Scopes",
        cell: (i) => i.getValue().join(", "),
      }),
      columnHelper.accessor("status", {
        header: "Status",
        cell: (i) => <StatusBadge status={i.getValue()} />,
      }),
      columnHelper.display({
        id: "actions",
        header: "Actions",
        cell: ({ row }) => (
          <div className="flex gap-3">
            {row.original.status === ApiIntegrationStatus.Requested && (
              <button
                type="button"
                className="text-xs font-medium text-emerald-400 light:text-emerald-700 hover:underline"
                onClick={() => authorizeMut.mutate(row.original)}
              >
                Authorize
              </button>
            )}
            {row.original.status !== ApiIntegrationStatus.Revoked && (
              <button
                type="button"
                className="text-xs font-medium text-red-400 light:text-red-600 hover:underline"
                onClick={() => revokeMut.mutate(row.original.uuid)}
              >
                Revoke
              </button>
            )}
          </div>
        ),
      }),
    ],
    [authorizeMut, revokeMut],
  );

  return (
    <div className="space-y-4">
      {oneTimeSecret && (
        <div className="rounded-md border border-warning-500/40 bg-warning-500/10 p-4 text-sm text-ink light:border-amber-300 light:bg-amber-50 light:text-amber-900">
          <div className="font-semibold">Copy this one-time Client Secret now — it will not be shown again:</div>
          <code className="mt-1 block break-all rounded bg-surface-card light:bg-light-surface-card p-2 font-mono text-xs">
            {oneTimeSecret}
          </code>
        </div>
      )}
      <Toolbar>
        <div />
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="rounded-lg bg-primary-500 px-3.5 py-2 text-sm font-medium text-white hover:bg-primary-600"
        >
          Request Integration
        </button>
      </Toolbar>
      <DataTable
        columns={columns}
        data={query.data ?? []}
        isLoading={query.isLoading}
        isError={query.isError}
        errorMessage={query.error?.message ?? "Failed to load API integrations."}
        getRowKey={(r) => r.uuid}
        emptyIcon={<KeyIcon className="h-6 w-6" />}
        emptyTitle="No API integrations yet"
        emptyDescription="Request an integration with explicit granular permission scopes."
      />
      <Drawer isOpen={isOpen} onClose={() => setIsOpen(false)} title="Request API Integration">
        <div className="space-y-3">
          {createMut.error && <ErrorAlert message={createMut.error.message} />}
          <TextInput label="Integration Name" value={name} onChange={(e) => setName(e.target.value)} placeholder="E-Commerce Sync" />
          <TextInput label="Description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Optional purpose" />
          <TextInput
            label="Requested Scopes (comma-separated, API-001)"
            value={scopesInput}
            onChange={(e) => setScopesInput(e.target.value)}
          />
          <LoadingButton isLoading={createMut.isPending} disabled={!name.trim()} onClick={() => createMut.mutate()}>
            Submit Request
          </LoadingButton>
        </div>
      </Drawer>
    </div>
  );
}
