"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ErrorAlert, LoadingButton, Select } from "@ledgerone/ui";
import { apiClient, type ApiError } from "@/services/api-client";
import { PageHeader } from "@/components/ui/PageHeader";
import { CompanyContextBar } from "@/modules/sales/components/CompanyContextBar";
import { useCurrentCompany } from "@/hooks/use-current-company";

interface Envelope<T> { data: T; }

export function InventoryExtensionsScreen() {
  const { companyUuid } = useCurrentCompany();
  return (
    <div className="space-y-6">
      <PageHeader
        title="Serial Numbers & Stock Valuation"
        description="Unit-level Serial tracking (Ch.41, SER-001–SER-003) and FIFO / Weighted-Average Valuation (Ch.43, VAL-001–VAL-003)."
      />
      <CompanyContextBar />
      {companyUuid && <Panels companyUuid={companyUuid} />}
    </div>
  );
}

function Panels({ companyUuid }: { companyUuid: string }) {
  const qc = useQueryClient();
  const [method, setMethod] = useState("FIFO");
  const serials = useQuery<Array<{ uuid: string; serialNumber: string; status: string; movementCount: number }>, ApiError>({
    queryKey: ["inv-ext", "serials", companyUuid],
    queryFn: async () => (await apiClient.get<Envelope<any[]>>("/inventory-ext/serial-numbers", { params: { companyUuid } })).data.data,
  });
  const valuation = useQuery<{ method: string; activeLayerCount: number; totalQuantity: string; totalValue: string; weightedAverageCost: string }, ApiError>({
    queryKey: ["inv-ext", "val", companyUuid],
    queryFn: async () => (await apiClient.get<Envelope<any>>("/inventory-ext/valuations", { params: { companyUuid } })).data.data,
  });
  const savePolicy = useMutation({
    mutationFn: () => apiClient.put("/inventory-ext/valuations/policy", { companyUuid, method, changeReason: "Configured via UI" }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["inv-ext", "val", companyUuid] }),
  });

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm space-y-3">
        <h2 className="text-base font-semibold text-slate-900">Stock Valuation (Ch.43, VAL-001–003)</h2>
        {valuation.error && <ErrorAlert message={valuation.error.message} />}
        {valuation.data && (
          <dl className="space-y-1 text-sm">
            <div className="flex justify-between"><dt className="text-slate-600">Active Method</dt><dd className="font-semibold">{valuation.data.method}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-600">Active Layers</dt><dd>{valuation.data.activeLayerCount}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-600">Total Qty</dt><dd>{valuation.data.totalQuantity}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-600">Total Value</dt><dd>{valuation.data.totalValue}</dd></div>
            <div className="flex justify-between"><dt className="text-slate-600">Weighted Avg Cost</dt><dd>{valuation.data.weightedAverageCost}</dd></div>
          </dl>
        )}
        <div className="flex gap-2 items-end pt-2">
          <div className="flex-1">
            <Select label="Method" value={method} onChange={setMethod} options={[{ value: "FIFO", label: "FIFO" }, { value: "WEIGHTED_AVERAGE", label: "WEIGHTED_AVERAGE" }]} />
          </div>
          <LoadingButton isLoading={savePolicy.isPending} onClick={() => savePolicy.mutate()}>Save Policy</LoadingButton>
        </div>
      </section>

      <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm space-y-3">
        <h2 className="text-base font-semibold text-slate-900">Serial Numbers (Ch.41, SER-001–003)</h2>
        {serials.error && <ErrorAlert message={serials.error.message} />}
        <ul className="space-y-1 text-sm text-slate-700">
          {(serials.data ?? []).map((s) => (
            <li key={s.uuid} className="flex justify-between">
              <span>{s.serialNumber}</span>
              <span className="text-xs text-slate-500">{s.status} • {s.movementCount} move(s)</span>
            </li>
          ))}
          {serials.data?.length === 0 && <li className="text-slate-400">No serial numbers registered yet.</li>}
        </ul>
      </section>
    </div>
  );
}
