"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { createColumnHelper } from "@tanstack/react-table";
import type { AuditLogResponseDto } from "@ledgerone/shared-types";
import { ShieldCheckIcon } from "@ledgerone/ui";
import * as platformService from "@/services/platform.service";
import type { ApiError } from "@/services/api-client";
import { PageHeader } from "@/components/ui/PageHeader";
import { Toolbar } from "@/components/ui/Toolbar";
import { SearchBox } from "@/components/ui/SearchBox";
import { DataTable } from "@/components/data/DataTable";
import { CompanyContextBar } from "@/modules/sales/components/CompanyContextBar";
import { useCurrentCompany } from "@/hooks/use-current-company";

const columnHelper = createColumnHelper<AuditLogResponseDto>();

export function AuditLogsScreen() {
  const { companyUuid } = useCurrentCompany();
  const [search, setSearch] = useState("");
  const query = useQuery<AuditLogResponseDto[], ApiError>({
    queryKey: ["platform", "audit-logs", companyUuid],
    queryFn: () => platformService.listAuditLogs(companyUuid ? { companyUuid } : undefined),
  });

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    const items = query.data ?? [];
    if (!term) return items;
    return items.filter(
      (a) =>
        a.action.toLowerCase().includes(term) ||
        a.entityType.toLowerCase().includes(term) ||
        a.actorUserUuid.toLowerCase().includes(term),
    );
  }, [query.data, search]);

  const columns = useMemo(
    () => [
      columnHelper.accessor("createdAt", {
        header: "Timestamp",
        cell: (i) => new Date(i.getValue()).toLocaleString(),
      }),
      columnHelper.accessor("action", { header: "Action" }),
      columnHelper.accessor("entityType", { header: "Entity" }),
      columnHelper.accessor("actorType", { header: "Actor Type" }),
      columnHelper.accessor("actorUserUuid", { header: "Actor UUID" }),
      columnHelper.accessor("reason", {
        header: "Reason",
        cell: (i) => i.getValue() ?? "—",
      }),
    ],
    [],
  );

  return (
    <div>
      <PageHeader
        title="Audit Logs"
        description="Immutable append-only activity log capturing who, what, when, and why (Ch.85, AUD-101–AUD-104)."
      />
      <CompanyContextBar />
      <Toolbar>
        <SearchBox value={search} onChange={setSearch} placeholder="Filter by action or entity..." />
      </Toolbar>
      <DataTable
        columns={columns}
        data={filtered}
        isLoading={query.isLoading}
        isError={query.isError}
        errorMessage={query.error?.message ?? "Failed to load audit logs."}
        getRowKey={(r) => r.uuid}
        emptyIcon={<ShieldCheckIcon className="h-6 w-6" />}
        emptyTitle="No audit entries yet"
        emptyDescription="Actions such as imports, exports, attachments, and API integration changes appear here."
      />
    </div>
  );
}
