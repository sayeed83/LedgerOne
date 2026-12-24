"use client";

import Link from "next/link";
import { useState } from "react";
import {
  DASHBOARD_WIDGET_KEYS,
  type DashboardWidgetKey,
} from "@ledgerone/shared-types";
import { Drawer, ErrorAlert, LoadingButton, TextInput } from "@ledgerone/ui";
import { PageHeader } from "@/components/ui/PageHeader";
import { useCurrentCompany } from "@/hooks/use-current-company";
import { CompanyContextBar } from "@/modules/sales/components/CompanyContextBar";
import {
  useCreateDashboard,
  useDashboardsByCompany,
  useExecutiveDashboard,
} from "../hooks/use-reporting";
import { getReportingErrorMessage } from "../utils/reporting-error-messages";

export function DashboardsScreen() {
  const { companyUuid } = useCurrentCompany();

  return (
    <div>
      <PageHeader
        title="Executive & Role Dashboards"
        description="Live cross-module widgets with per-widget freshness (Ch.83, DSH-002) and role-scoped dashboard configurations (DSH-003)."
      />
      <CompanyContextBar />
      {companyUuid && <DashboardsContent companyUuid={companyUuid} />}
    </div>
  );
}

function DashboardsContent({ companyUuid }: { companyUuid: string }) {
  const execQuery = useExecutiveDashboard(companyUuid);
  const dashboardsQuery = useDashboardsByCompany(companyUuid);
  const createDashboard = useCreateDashboard(companyUuid);

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [roleName, setRoleName] = useState("Accountant");
  const [isDefault, setIsDefault] = useState(false);
  const [selectedWidgets, setSelectedWidgets] = useState<DashboardWidgetKey[]>([
    "FINANCIAL_OVERVIEW",
    "SALES_SUMMARY",
    "KPI_TRACKER",
  ]);

  const toggleWidget = (key: DashboardWidgetKey) => {
    setSelectedWidgets((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key],
    );
  };

  return (
    <div className="space-y-6">
      {(execQuery.error || dashboardsQuery.error) && (
        <ErrorAlert
          message={getReportingErrorMessage(execQuery.error ?? dashboardsQuery.error)}
        />
      )}

      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Live Executive Dashboard</h2>
            <p className="text-sm text-slate-600">
              {execQuery.data
                ? `Updated ${new Date(execQuery.data.generatedAt).toLocaleString()}`
                : "Loading widgets..."}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsDrawerOpen(true)}
            className="rounded-md bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            New Dashboard Config
          </button>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {(execQuery.data?.widgets ?? []).map((widget) => (
            <div key={widget.widgetKey} className="rounded-md border border-slate-200 p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900">{widget.title}</h3>
                <span className="rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                  {widget.freshness}
                </span>
              </div>
              <dl className="mt-3 space-y-1 text-sm">
                {Object.entries(widget.metrics).map(([metric, value]) => (
                  <div key={metric} className="flex items-center justify-between gap-2">
                    <dt className="text-slate-600">{metric}</dt>
                    <dd className="font-medium text-slate-900">{value}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2 text-xs text-slate-500">
                <span>{new Date(widget.generatedAt).toLocaleTimeString()}</span>
                <Link href={widget.href} className="font-medium text-blue-600 hover:underline">
                  Open →
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Saved Role-Scoped Dashboards</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {(dashboardsQuery.data ?? []).map((dashboard) => (
            <div key={dashboard.uuid} className="rounded-md border border-slate-200 p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold text-slate-900">{dashboard.name}</h3>
                <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                  {dashboard.roleName}
                  {dashboard.isDefault ? " • Default" : ""}
                </span>
              </div>
              {dashboard.description && (
                <p className="mt-1 text-sm text-slate-600">{dashboard.description}</p>
              )}
              <div className="mt-3 flex flex-wrap gap-1.5">
                {dashboard.widgets.map((widgetKey) => (
                  <span
                    key={widgetKey}
                    className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs text-slate-700"
                  >
                    {widgetKey}
                  </span>
                ))}
              </div>
            </div>
          ))}
          {dashboardsQuery.data?.length === 0 && (
            <p className="text-sm text-slate-500">No saved dashboard configurations yet.</p>
          )}
        </div>
      </section>

      <Drawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        title="New Dashboard Configuration"
      >
        <div className="space-y-4">
          {createDashboard.error && (
            <ErrorAlert message={getReportingErrorMessage(createDashboard.error)} />
          )}
          <TextInput
            label="Dashboard Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Finance Executive View"
          />
          <TextInput
            label="Description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Optional description"
          />
          <TextInput
            label="Role Scope"
            value={roleName}
            onChange={(e) => setRoleName(e.target.value)}
            placeholder="Accountant"
          />
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={isDefault}
              onChange={(e) => setIsDefault(e.target.checked)}
            />
            Default dashboard for this role
          </label>
          <div>
            <div className="mb-2 text-sm font-medium text-slate-700">Widgets</div>
            <div className="space-y-1.5">
              {DASHBOARD_WIDGET_KEYS.map((key) => (
                <label key={key} className="flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={selectedWidgets.includes(key)}
                    onChange={() => toggleWidget(key)}
                  />
                  {key}
                </label>
              ))}
            </div>
          </div>
          <LoadingButton
            isLoading={createDashboard.isPending}
            disabled={!name.trim() || !roleName.trim() || selectedWidgets.length === 0}
            onClick={() => {
              createDashboard.mutate(
                {
                  name,
                  description: description.trim() || null,
                  roleName,
                  isDefault,
                  widgets: selectedWidgets,
                },
                {
                  onSuccess: () => {
                    setIsDrawerOpen(false);
                    setName("");
                    setDescription("");
                    setIsDefault(false);
                  },
                },
              );
            }}
          >
            Save Dashboard
          </LoadingButton>
        </div>
      </Drawer>
    </div>
  );
}
