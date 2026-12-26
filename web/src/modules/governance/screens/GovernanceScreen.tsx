"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ErrorAlert, LoadingButton, Select, TextInput } from "@ledgerone/ui";
import { apiClient, type ApiError } from "@/services/api-client";
import { PageHeader } from "@/components/ui/PageHeader";
import { CompanyContextBar } from "@/modules/sales/components/CompanyContextBar";
import { useCurrentCompany } from "@/hooks/use-current-company";

interface Envelope<T> { data: T; }

export function GovernanceScreen() {
  const { companyUuid } = useCurrentCompany();
  return (
    <div className="space-y-6">
      <PageHeader
        title="Governance & Org Controls"
        description="Time Zones (Ch.8), Business Locations (Ch.9), Approval Workflows (Ch.13), and Authority Delegations (Ch.14)."
      />
      <CompanyContextBar />
      {companyUuid && <GovernancePanels companyUuid={companyUuid} />}
    </div>
  );
}

function GovernancePanels({ companyUuid }: { companyUuid: string }) {
  const qc = useQueryClient();
  const [ianaZone, setIanaZone] = useState("Asia/Kolkata");
  const [locName, setLocName] = useState("");
  const [locType, setLocType] = useState("REGISTERED");
  const [countryCode, setCountryCode] = useState("IN");
  const [wfName, setWfName] = useState("");
  const [wfEntity, setWfEntity] = useState("PurchaseOrder");
  const [wfThreshold, setWfThreshold] = useState("10000");

  const tzQuery = useQuery<Array<{ uuid: string; ianaZone: string; isDefault: boolean }>, ApiError>({
    queryKey: ["gov", "tz", companyUuid],
    queryFn: async () => (await apiClient.get<Envelope<any[]>>("/time-zones", { params: { companyUuid } })).data.data,
  });
  const locQuery = useQuery<Array<{ uuid: string; name: string; locationType: string; countryCode: string }>, ApiError>({
    queryKey: ["gov", "loc", companyUuid],
    queryFn: async () => (await apiClient.get<Envelope<any[]>>("/business-locations", { params: { companyUuid } })).data.data,
  });
  const wfQuery = useQuery<Array<{ uuid: string; name: string; entityType: string; thresholdAmount: string; approverRole: string }>, ApiError>({
    queryKey: ["gov", "wf", companyUuid],
    queryFn: async () => (await apiClient.get<Envelope<any[]>>("/approval-workflows", { params: { companyUuid } })).data.data,
  });
  const dlgQuery = useQuery<Array<{ uuid: string; scope: string; delegateUserUuid: string; isActive: boolean }>, ApiError>({
    queryKey: ["gov", "dlg", companyUuid],
    queryFn: async () => (await apiClient.get<Envelope<any[]>>("/delegations", { params: { companyUuid } })).data.data,
  });

  const addTz = useMutation({
    mutationFn: () => apiClient.post("/time-zones", { companyUuid, ianaZone, isDefault: true }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["gov", "tz", companyUuid] }),
  });
  const addLoc = useMutation({
    mutationFn: () => apiClient.post("/business-locations", { companyUuid, name: locName, locationType: locType, addressLine1: "Primary Address", countryCode }),
    onSuccess: () => { setLocName(""); void qc.invalidateQueries({ queryKey: ["gov", "loc", companyUuid] }); },
  });
  const addWf = useMutation({
    mutationFn: () => apiClient.post("/approval-workflows", { companyUuid, entityType: wfEntity, name: wfName, thresholdAmount: wfThreshold, approverRole: "Administrator" }),
    onSuccess: () => { setWfName(""); void qc.invalidateQueries({ queryKey: ["gov", "wf", companyUuid] }); },
  });

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <section className="rounded-lg border border-surface-border light:border-light-surface-border bg-surface-card light:bg-light-surface-card p-5 shadow-sm space-y-3">
        <h2 className="text-base font-semibold text-ink light:text-light-ink">Time Zones (Ch.8, TZ-001)</h2>
        {tzQuery.error && <ErrorAlert message={tzQuery.error.message} />}
        <div className="flex gap-2 items-end">
          <div className="flex-1"><TextInput label="IANA Zone" value={ianaZone} onChange={(e) => setIanaZone(e.target.value)} /></div>
          <LoadingButton isLoading={addTz.isPending} onClick={() => addTz.mutate()}>Set</LoadingButton>
        </div>
        <ul className="text-sm text-ink light:text-light-ink space-y-1">
          {(tzQuery.data ?? []).map((t) => <li key={t.uuid}>{t.ianaZone} {t.isDefault ? "• Default" : ""}</li>)}
        </ul>
      </section>

      <section className="rounded-lg border border-surface-border light:border-light-surface-border bg-surface-card light:bg-light-surface-card p-5 shadow-sm space-y-3">
        <h2 className="text-base font-semibold text-ink light:text-light-ink">Business Locations (Ch.9, LOC-001)</h2>
        <div className="grid gap-2 sm:grid-cols-3">
          <TextInput label="Name" value={locName} onChange={(e) => setLocName(e.target.value)} placeholder="HQ" />
          <Select label="Type" value={locType} onChange={setLocType} options={["REGISTERED", "BILLING", "SHIPPING", "WAREHOUSE"].map((v) => ({ value: v, label: v }))} />
          <TextInput label="Country" value={countryCode} onChange={(e) => setCountryCode(e.target.value)} placeholder="IN" />
        </div>
        <LoadingButton isLoading={addLoc.isPending} disabled={!locName.trim()} onClick={() => addLoc.mutate()}>Add Location</LoadingButton>
        <ul className="text-sm text-ink light:text-light-ink space-y-1">
          {(locQuery.data ?? []).map((l) => <li key={l.uuid}>{l.name} ({l.locationType} • {l.countryCode})</li>)}
        </ul>
      </section>

      <section className="rounded-lg border border-surface-border light:border-light-surface-border bg-surface-card light:bg-light-surface-card p-5 shadow-sm space-y-3">
        <h2 className="text-base font-semibold text-ink light:text-light-ink">Approval Workflows (Ch.13, APR-001–004)</h2>
        <div className="grid gap-2 sm:grid-cols-3">
          <TextInput label="Workflow Name" value={wfName} onChange={(e) => setWfName(e.target.value)} placeholder="PO > 10k" />
          <TextInput label="Entity Type" value={wfEntity} onChange={(e) => setWfEntity(e.target.value)} />
          <TextInput label="Threshold" value={wfThreshold} onChange={(e) => setWfThreshold(e.target.value)} />
        </div>
        <LoadingButton isLoading={addWf.isPending} disabled={!wfName.trim()} onClick={() => addWf.mutate()}>Add Workflow</LoadingButton>
        <ul className="text-sm text-ink light:text-light-ink space-y-1">
          {(wfQuery.data ?? []).map((w) => <li key={w.uuid}>{w.name} — {w.entityType} ≥ {w.thresholdAmount}</li>)}
        </ul>
      </section>

      <section className="rounded-lg border border-surface-border light:border-light-surface-border bg-surface-card light:bg-light-surface-card p-5 shadow-sm space-y-3">
        <h2 className="text-base font-semibold text-ink light:text-light-ink">Authority Delegations (Ch.14)</h2>
        <p className="text-xs text-ink-faint light:text-light-ink-faint">Active delegations configured via <code>/api/v1/delegations</code>.</p>
        <ul className="text-sm text-ink light:text-light-ink space-y-1">
          {(dlgQuery.data ?? []).map((d) => <li key={d.uuid}>{d.scope} → {d.delegateUserUuid} ({d.isActive ? "Active" : "Revoked"})</li>)}
          {dlgQuery.data?.length === 0 && <li className="text-ink-faint light:text-light-ink-faint">No delegations yet.</li>}
        </ul>
      </section>
    </div>
  );
}
