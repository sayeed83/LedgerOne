"use client";

import { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  SalesReturnStatus,
  type ProductResponseDto,
} from "@ledgerone/shared-types";
import {
  Alert,
  ArrowsRightLeftIcon,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Drawer,
  ErrorAlert,
  LoadingButton,
  Skeleton,
  TextInput,
} from "@ledgerone/ui";
import * as inventoryService from "@/services/inventory.service";
import type { ApiError } from "@/services/api-client";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useCompanyWarehouses } from "../hooks/use-sales-orders";
import {
  useApproveSalesReturn,
  useCompleteSalesReturn,
  useInspectSalesReturn,
  useReceiveSalesReturn,
  useSalesReturn,
} from "../hooks/use-sales-returns";
import { getSalesErrorMessage } from "../utils/sales-error-messages";

export function SalesReturnDetailScreen() {
  const router = useRouter();
  const params = useParams<{ salesReturnUuid: string }>();
  const salesReturnUuid = params.salesReturnUuid;

  const returnQuery = useSalesReturn(salesReturnUuid);
  const companyUuid = returnQuery.data?.companyUuid ?? "";

  const productsQuery = useQuery<ProductResponseDto[], ApiError>({
    queryKey: ["inventory", "products", "for-select", companyUuid],
    queryFn: () => inventoryService.listProductsByCompany(companyUuid),
    enabled: Boolean(companyUuid),
  });
  const warehousesQuery = useCompanyWarehouses(companyUuid || null);

  const approveReturn = useApproveSalesReturn(salesReturnUuid);
  const receiveReturn = useReceiveSalesReturn(salesReturnUuid);
  const inspectReturn = useInspectSalesReturn(salesReturnUuid);
  const completeReturn = useCompleteSalesReturn(salesReturnUuid);

  const [isInspectOpen, setIsInspectOpen] = useState(false);
  const [resalableByLine, setResalableByLine] = useState<Record<string, string>>({});
  const [damagedByLine, setDamagedByLine] = useState<Record<string, string>>({});
  const [notesByLine, setNotesByLine] = useState<Record<string, string>>({});

  const [isCompleteOpen, setIsCompleteOpen] = useState(false);
  const [creditNoteNumber, setCreditNoteNumber] = useState("");

  const productByUuid = useMemo(
    () => new Map((productsQuery.data ?? []).map((p) => [p.uuid, p])),
    [productsQuery.data],
  );
  const warehouseByUuid = useMemo(
    () => new Map((warehousesQuery.data ?? []).map((w) => [w.uuid, w])),
    [warehousesQuery.data],
  );

  const salesReturn = returnQuery.data;

  const openInspectDrawer = () => {
    if (!salesReturn) return;
    const nextResalable: Record<string, string> = {};
    const nextDamaged: Record<string, string> = {};
    const nextNotes: Record<string, string> = {};
    for (const line of salesReturn.lines) {
      nextResalable[line.uuid] = line.quantityReturned;
      nextDamaged[line.uuid] = "0";
      nextNotes[line.uuid] = "";
    }
    setResalableByLine(nextResalable);
    setDamagedByLine(nextDamaged);
    setNotesByLine(nextNotes);
    setIsInspectOpen(true);
  };

  return (
    <div>
      <PageHeader
        title="Sales Return"
        description="RMA workflow: Requested → Approved → Received → Inspected → Completed (Ch.52)."
        actions={
          <LoadingButton variant="ghost" size="sm" isLoading={false} onClick={() => router.push("/sales-returns")}>
            Back to Sales Returns
          </LoadingButton>
        }
      />

      {returnQuery.isLoading && (
        <Card>
          <CardContent className="pt-6">
            <Skeleton variant="text" className="w-1/3" />
          </CardContent>
        </Card>
      )}

      {returnQuery.isError && (
        <Alert
          variant="error"
          message={getSalesErrorMessage(returnQuery.error) ?? "Failed to load Sales Return."}
        />
      )}

      {salesReturn && (
        <div className="flex flex-col gap-6">
          <ErrorAlert message={getSalesErrorMessage(approveReturn.error ?? receiveReturn.error)} />

          <Card>
            <CardHeader className="flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-500/15 text-primary-400">
                  <ArrowsRightLeftIcon className="h-5 w-5" />
                </span>
                <CardTitle>{salesReturn.returnNumber}</CardTitle>
                <StatusBadge status={salesReturn.status} />
              </div>
              <div className="flex items-center gap-2">
                {salesReturn.status === SalesReturnStatus.Requested && (
                  <LoadingButton
                    size="sm"
                    isLoading={approveReturn.isPending}
                    loadingLabel="Approving…"
                    onClick={() => approveReturn.mutate()}
                  >
                    Approve RMA
                  </LoadingButton>
                )}
                {salesReturn.status === SalesReturnStatus.Approved && (
                  <LoadingButton
                    size="sm"
                    isLoading={receiveReturn.isPending}
                    loadingLabel="Receiving…"
                    onClick={() => receiveReturn.mutate()}
                  >
                    Mark Received
                  </LoadingButton>
                )}
                {salesReturn.status === SalesReturnStatus.Received && (
                  <LoadingButton size="sm" isLoading={false} onClick={openInspectDrawer}>
                    Inspect Condition
                  </LoadingButton>
                )}
                {salesReturn.status === SalesReturnStatus.Inspected && (
                  <LoadingButton
                    size="sm"
                    isLoading={false}
                    onClick={() => {
                      setCreditNoteNumber(`CRN-${salesReturn.returnNumber}`);
                      setIsCompleteOpen(true);
                    }}
                  >
                    Complete Return
                  </LoadingButton>
                )}
                {salesReturn.creditNoteUuid && (
                  <LoadingButton
                    variant="ghost"
                    size="sm"
                    isLoading={false}
                    onClick={() => router.push(`/credit-notes/${salesReturn.creditNoteUuid}`)}
                  >
                    View Credit Note
                  </LoadingButton>
                )}
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 pt-4">
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                <Field label="Return Date" value={salesReturn.returnDate} />
                <Field
                  label="Warehouse"
                  value={warehouseByUuid.get(salesReturn.warehouseUuid)?.name ?? salesReturn.warehouseUuid}
                />
                <Field label="Reason" value={salesReturn.reason ?? "—"} />
                <Field label="Credit Note" value={salesReturn.creditNoteUuid ?? "Pending completion"} />
                <Field label="Approved At" value={salesReturn.approvedAt?.slice(0, 10) ?? "—"} />
                <Field label="Received At" value={salesReturn.receivedAt?.slice(0, 10) ?? "—"} />
                <Field label="Inspected At" value={salesReturn.inspectedAt?.slice(0, 10) ?? "—"} />
                <Field label="Completed At" value={salesReturn.completedAt?.slice(0, 10) ?? "—"} />
              </dl>
              {salesReturn.notes && <Field label="Notes" value={salesReturn.notes} />}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Returned Lines</CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-surface-border light:border-light-surface-border text-xs uppercase tracking-wide text-ink-muted light:text-light-ink-muted">
                      <th className="py-2 pr-4">Product</th>
                      <th className="py-2 pr-4">Returned</th>
                      <th className="py-2 pr-4">Resalable</th>
                      <th className="py-2 pr-4">Damaged</th>
                      <th className="py-2 pr-4">Stock Movement</th>
                      <th className="py-2">Inspection Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {salesReturn.lines.map((line) => {
                      const product = productByUuid.get(line.productUuid);
                      return (
                        <tr
                          key={line.uuid}
                          className="border-b border-surface-border/60 light:border-light-surface-border/60 last:border-b-0"
                        >
                          <td className="py-3 pr-4">
                            {product ? `${product.productCode} — ${product.name}` : line.productUuid}
                          </td>
                          <td className="py-3 pr-4">{line.quantityReturned}</td>
                          <td className="py-3 pr-4">{line.quantityResalable}</td>
                          <td className="py-3 pr-4">{line.quantityDamaged}</td>
                          <td className="py-3 pr-4">{line.stockMovementUuid ?? "—"}</td>
                          <td className="py-3">{line.inspectionNotes ?? "—"}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <Drawer
        isOpen={isInspectOpen}
        onClose={() => setIsInspectOpen(false)}
        title="Inspect Returned Goods"
        description="Assess each line into resalable and damaged units. Resalable + damaged must equal returned quantity (§52.12)."
      >
        {salesReturn && (
          <form
            className="flex flex-col gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              inspectReturn.mutate(
                {
                  lines: salesReturn.lines.map((line) => ({
                    salesReturnLineUuid: line.uuid,
                    quantityResalable: (resalableByLine[line.uuid] ?? "0").trim(),
                    quantityDamaged: (damagedByLine[line.uuid] ?? "0").trim(),
                    inspectionNotes: (notesByLine[line.uuid] ?? "").trim() || null,
                  })),
                },
                { onSuccess: () => setIsInspectOpen(false) },
              );
            }}
          >
            <ErrorAlert message={getSalesErrorMessage(inspectReturn.error)} />
            {salesReturn.lines.map((line) => {
              const product = productByUuid.get(line.productUuid);
              return (
                <div
                  key={line.uuid}
                  className="flex flex-col gap-2 rounded-lg border border-surface-border light:border-light-surface-border p-3"
                >
                  <p className="text-sm font-medium">
                    {product ? `${product.productCode} — ${product.name}` : line.productUuid} (returned{" "}
                    {line.quantityReturned})
                  </p>
                  <TextInput
                    label="Resalable Qty"
                    value={resalableByLine[line.uuid] ?? "0"}
                    onChange={(e) =>
                      setResalableByLine((prev) => ({ ...prev, [line.uuid]: e.target.value }))
                    }
                    required
                  />
                  <TextInput
                    label="Damaged Qty (not restocked)"
                    value={damagedByLine[line.uuid] ?? "0"}
                    onChange={(e) =>
                      setDamagedByLine((prev) => ({ ...prev, [line.uuid]: e.target.value }))
                    }
                    required
                  />
                  <TextInput
                    label="Inspection Notes"
                    value={notesByLine[line.uuid] ?? ""}
                    onChange={(e) =>
                      setNotesByLine((prev) => ({ ...prev, [line.uuid]: e.target.value }))
                    }
                  />
                </div>
              );
            })}
            <LoadingButton type="submit" isLoading={inspectReturn.isPending} loadingLabel="Saving…" className="w-full">
              Save Condition Assessment
            </LoadingButton>
          </form>
        )}
      </Drawer>

      <Drawer
        isOpen={isCompleteOpen}
        onClose={() => setIsCompleteOpen(false)}
        title="Complete Sales Return"
        description="Restocks resalable units via Stock Receipt movement (SRT-002) and generates a linked Draft Credit Note (SRT-003)."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            completeReturn.mutate(
              { creditNoteNumber: creditNoteNumber.trim() },
              {
                onSuccess: (updated) => {
                  setIsCompleteOpen(false);
                  if (updated.creditNoteUuid) {
                    router.push(`/credit-notes/${updated.creditNoteUuid}`);
                  }
                },
              },
            );
          }}
        >
          <ErrorAlert message={getSalesErrorMessage(completeReturn.error)} />
          <TextInput
            label="Credit Note Number"
            value={creditNoteNumber}
            onChange={(e) => setCreditNoteNumber(e.target.value)}
            required
          />
          <LoadingButton
            type="submit"
            isLoading={completeReturn.isPending}
            disabled={!creditNoteNumber.trim()}
            loadingLabel="Completing…"
            className="w-full"
          >
            Restock &amp; Generate Credit Note
          </LoadingButton>
        </form>
      </Drawer>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-ink-muted light:text-light-ink-muted">{label}</dt>
      <dd className="mt-1 text-sm text-ink light:text-light-ink">{value}</dd>
    </div>
  );
}
