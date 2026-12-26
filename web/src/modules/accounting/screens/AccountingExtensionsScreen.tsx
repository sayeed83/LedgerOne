"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ErrorAlert, LoadingButton, TextInput } from "@ledgerone/ui";
import { apiClient, type ApiError } from "@/services/api-client";
import { PageHeader } from "@/components/ui/PageHeader";
import { CompanyContextBar } from "@/modules/sales/components/CompanyContextBar";
import { useCurrentCompany } from "@/hooks/use-current-company";

interface Envelope<T> { data: T; }

export function AccountingExtensionsScreen() {
  const { companyUuid } = useCurrentCompany();
  return (
    <div className="space-y-6">
      <PageHeader
        title="Accounting Extensions"
        description="Vouchers & Posting Rules (Ch.21–23), Cash Flow (Ch.27), Cost Centers (Ch.28), Budgets (Ch.29), Multi-Currency (Ch.30), and Financial Closing (Ch.32)."
      />
      <CompanyContextBar />
      {companyUuid && <Panels companyUuid={companyUuid} />}
    </div>
  );
}

function Panels({ companyUuid }: { companyUuid: string }) {
  const qc = useQueryClient();
  const [ccCode, setCcCode] = useState("");
  const [ccName, setCcName] = useState("");
  const [vtCode, setVtCode] = useState("");
  const [vtName, setVtName] = useState("");

  const cf = useQuery<{ operatingCashFlow: string; investingCashFlow: string; financingCashFlow: string; netCashChange: string }, ApiError>({
    queryKey: ["acc-ext", "cf", companyUuid],
    queryFn: async () => (await apiClient.get<Envelope<any>>("/accounting-ext/cash-flow", { params: { companyUuid } })).data.data,
  });
  const ccs = useQuery<Array<{ uuid: string; code: string; name: string }>, ApiError>({
    queryKey: ["acc-ext", "cc", companyUuid],
    queryFn: async () => (await apiClient.get<Envelope<any[]>>("/accounting-ext/cost-centers", { params: { companyUuid } })).data.data,
  });
  const vts = useQuery<Array<{ uuid: string; code: string; name: string; prefix: string }>, ApiError>({
    queryKey: ["acc-ext", "vt", companyUuid],
    queryFn: async () => (await apiClient.get<Envelope<any[]>>("/accounting-ext/voucher-types", { params: { companyUuid } })).data.data,
  });
  const budgets = useQuery<Array<{ uuid: string; name: string; totalBudgeted: string }>, ApiError>({
    queryKey: ["acc-ext", "budgets", companyUuid],
    queryFn: async () => (await apiClient.get<Envelope<any[]>>("/accounting-ext/budgets", { params: { companyUuid } })).data.data,
  });
  const closings = useQuery<Array<{ uuid: string; fiscalPeriodUuid: string; status: string }>, ApiError>({
    queryKey: ["acc-ext", "closings", companyUuid],
    queryFn: async () => (await apiClient.get<Envelope<any[]>>("/accounting-ext/closings", { params: { companyUuid } })).data.data,
  });

  const addCc = useMutation({
    mutationFn: () => apiClient.post("/accounting-ext/cost-centers", { companyUuid, code: ccCode, name: ccName }),
    onSuccess: () => { setCcCode(""); setCcName(""); void qc.invalidateQueries({ queryKey: ["acc-ext", "cc", companyUuid] }); },
  });
  const addVt = useMutation({
    mutationFn: () => apiClient.post("/accounting-ext/voucher-types", { companyUuid, code: vtCode, name: vtName, prefix: vtCode.slice(0, 4).toUpperCase() }),
    onSuccess: () => { setVtCode(""); setVtName(""); void qc.invalidateQueries({ queryKey: ["acc-ext", "vt", companyUuid] }); },
  });

  return (
    <div className="space-y-6">
      <section className="rounded-lg border border-surface-border light:border-light-surface-border bg-surface-card light:bg-light-surface-card p-5 shadow-sm">
        <h2 className="text-base font-semibold text-ink light:text-light-ink">Cash Flow Statement (Ch.27)</h2>
        {cf.error && <ErrorAlert message={cf.error.message} />}
        {cf.data && (
          <div className="mt-3 grid gap-3 sm:grid-cols-4">
            <Card label="Operating" value={cf.data.operatingCashFlow} />
            <Card label="Investing" value={cf.data.investingCashFlow} />
            <Card label="Financing" value={cf.data.financingCashFlow} />
            <Card label="Net Cash Change" value={cf.data.netCashChange} />
          </div>
        )}
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-lg border border-surface-border light:border-light-surface-border bg-surface-card light:bg-light-surface-card p-5 shadow-sm space-y-3">
          <h2 className="text-base font-semibold text-ink light:text-light-ink">Voucher Types (Ch.21–23)</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            <TextInput label="Code" value={vtCode} onChange={(e) => setVtCode(e.target.value)} placeholder="PMT" />
            <TextInput label="Name" value={vtName} onChange={(e) => setVtName(e.target.value)} placeholder="Payment Voucher" />
          </div>
          <LoadingButton isLoading={addVt.isPending} disabled={!vtCode || !vtName} onClick={() => addVt.mutate()}>Add Voucher Type</LoadingButton>
          <ul className="text-sm text-ink light:text-light-ink space-y-1">
            {(vts.data ?? []).map((v) => <li key={v.uuid}>{v.code} — {v.name} ({v.prefix})</li>)}
          </ul>
        </section>

        <section className="rounded-lg border border-surface-border light:border-light-surface-border bg-surface-card light:bg-light-surface-card p-5 shadow-sm space-y-3">
          <h2 className="text-base font-semibold text-ink light:text-light-ink">Cost Centers (Ch.28, CCT-001–003)</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            <TextInput label="Code" value={ccCode} onChange={(e) => setCcCode(e.target.value)} placeholder="CC-OPS" />
            <TextInput label="Name" value={ccName} onChange={(e) => setCcName(e.target.value)} placeholder="Operations" />
          </div>
          <LoadingButton isLoading={addCc.isPending} disabled={!ccCode || !ccName} onClick={() => addCc.mutate()}>Add Cost Center</LoadingButton>
          <ul className="text-sm text-ink light:text-light-ink space-y-1">
            {(ccs.data ?? []).map((c) => <li key={c.uuid}>{c.code} — {c.name}</li>)}
          </ul>
        </section>

        <section className="rounded-lg border border-surface-border light:border-light-surface-border bg-surface-card light:bg-light-surface-card p-5 shadow-sm space-y-2">
          <h2 className="text-base font-semibold text-ink light:text-light-ink">Budgets (Ch.29)</h2>
          <ul className="text-sm text-ink light:text-light-ink space-y-1">
            {(budgets.data ?? []).map((b) => <li key={b.uuid}>{b.name} — {b.totalBudgeted}</li>)}
            {budgets.data?.length === 0 && <li className="text-ink-faint light:text-light-ink-faint">No budgets created yet.</li>}
          </ul>
        </section>

        <section className="rounded-lg border border-surface-border light:border-light-surface-border bg-surface-card light:bg-light-surface-card p-5 shadow-sm space-y-2">
          <h2 className="text-base font-semibold text-ink light:text-light-ink">Financial Closings (Ch.32)</h2>
          <ul className="text-sm text-ink light:text-light-ink space-y-1">
            {(closings.data ?? []).map((c) => <li key={c.uuid}>{c.fiscalPeriodUuid} — {c.status}</li>)}
            {closings.data?.length === 0 && <li className="text-ink-faint light:text-light-ink-faint">No closing checklists yet.</li>}
          </ul>
        </section>
      </div>
    </div>
  );
}

function Card({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-surface-border light:border-light-surface-border bg-surface-sunken light:bg-light-surface-sunken p-3">
      <div className="text-xs font-medium uppercase text-ink-faint light:text-light-ink-faint">{label}</div>
      <div className="mt-1 text-base font-semibold text-ink light:text-light-ink">{value}</div>
    </div>
  );
}
