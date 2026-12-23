"use client";

import { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  GoodsReceiptStatus,
  PurchaseInvoiceStatus,
  PurchaseReturnReason,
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
  Select,
  Skeleton,
  TextInput,
} from "@ledgerone/ui";
import * as inventoryService from "@/services/inventory.service";
import type { ApiError } from "@/services/api-client";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useCompanyWarehouses } from "@/modules/sales/hooks/use-sales-orders";
import { useAcceptGoodsReceipt, useGoodsReceipt, useInspectGoodsReceipt } from "../hooks/use-goods-receipts";
import { usePurchaseInvoicesByCompany } from "../hooks/use-purchase-invoices";
import { useCreatePurchaseReturn, usePurchaseReturnsByCompany } from "../hooks/use-purchase-returns";
import { getPurchaseErrorMessage } from "../utils/purchase-error-messages";

const RETURN_REASON_OPTIONS = [
  { value: PurchaseReturnReason.Defect, label: "Defect" },
  { value: PurchaseReturnReason.OverShipment, label: "Over-Shipment" },
  { value: PurchaseReturnReason.QualityFailure, label: "Quality Failure" },
];

export function GoodsReceiptDetailScreen() {
  const router = useRouter();
  const params = useParams<{ goodsReceiptUuid: string }>();
  const goodsReceiptUuid = params.goodsReceiptUuid;

  const receiptQuery = useGoodsReceipt(goodsReceiptUuid);
  const companyUuid = receiptQuery.data?.companyUuid ?? "";

  const productsQuery = useQuery<ProductResponseDto[], ApiError>({
    queryKey: ["inventory", "products", "for-select", companyUuid],
    queryFn: () => inventoryService.listProductsByCompany(companyUuid),
    enabled: Boolean(companyUuid),
  });
  const warehousesQuery = useCompanyWarehouses(companyUuid || null);

  const inspectReceipt = useInspectGoodsReceipt(goodsReceiptUuid);
  const acceptReceipt = useAcceptGoodsReceipt(companyUuid, goodsReceiptUuid);
  const purchaseReturnsQuery = usePurchaseReturnsByCompany(companyUuid || null, goodsReceiptUuid);
  const createPurchaseReturn = useCreatePurchaseReturn(companyUuid, goodsReceiptUuid);
  const invoicesQuery = usePurchaseInvoicesByCompany(companyUuid || null);

  const [isInspectOpen, setIsInspectOpen] = useState(false);
  const [acceptedByLine, setAcceptedByLine] = useState<Record<string, string>>({});
  const [rejectedByLine, setRejectedByLine] = useState<Record<string, string>>({});
  const [notesByLine, setNotesByLine] = useState<Record<string, string>>({});

  const [isReturnOpen, setIsReturnOpen] = useState(false);
  const [returnNumber, setReturnNumber] = useState("");
  const [returnDate, setReturnDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [returnReason, setReturnReason] = useState<string>(PurchaseReturnReason.Defect);
  const [returnInvoiceUuid, setReturnInvoiceUuid] = useState("");
  const [returnLineUuid, setReturnLineUuid] = useState("");
  const [returnQty, setReturnQty] = useState("");
  const [returnNotes, setReturnNotes] = useState("");

  const productByUuid = useMemo(
    () => new Map((productsQuery.data ?? []).map((p) => [p.uuid, p])),
    [productsQuery.data],
  );
  const warehouseByUuid = useMemo(
    () => new Map((warehousesQuery.data ?? []).map((w) => [w.uuid, w])),
    [warehousesQuery.data],
  );

  const receipt = receiptQuery.data;
  const lineOptions = useMemo(
    () =>
      (receipt?.lines ?? []).map((line) => {
        const product = productByUuid.get(line.productUuid);
        const label = product ? `${product.productCode} — ${product.name}` : line.productUuid;
        return { value: line.uuid, label: `${label} (received ${line.quantityReceived})` };
      }),
    [receipt?.lines, productByUuid],
  );
  const eligibleInvoiceOptions = useMemo(
    () =>
      (invoicesQuery.data ?? [])
        .filter(
          (i) =>
            i.status === PurchaseInvoiceStatus.Posted ||
            i.status === PurchaseInvoiceStatus.PartiallyPaid,
        )
        .map((i) => ({ value: i.uuid, label: `${i.invoiceNumber} (total ${i.totalAmount})` })),
    [invoicesQuery.data],
  );

  const openInspectDrawer = () => {
    if (!receipt) return;
    const nextAcc: Record<string, string> = {};
    const nextRej: Record<string, string> = {};
    const nextNotes: Record<string, string> = {};
    for (const line of receipt.lines) {
      nextAcc[line.uuid] = line.quantityReceived;
      nextRej[line.uuid] = "0";
      nextNotes[line.uuid] = "";
    }
    setAcceptedByLine(nextAcc);
    setRejectedByLine(nextRej);
    setNotesByLine(nextNotes);
    setIsInspectOpen(true);
  };

  return (
    <div>
      <PageHeader
        title="Goods Receipt"
        description="Quality inspection and Stock Receipt posting against the Purchase Order (Ch.57, GRC-002/GRC-003)."
        actions={
          <LoadingButton variant="ghost" size="sm" isLoading={false} onClick={() => router.push("/goods-receipts")}>
            Back to Goods Receipts
          </LoadingButton>
        }
      />

      {receiptQuery.isLoading && (
        <Card>
          <CardContent className="pt-6">
            <Skeleton variant="text" className="w-1/3" />
          </CardContent>
        </Card>
      )}

      {receiptQuery.isError && (
        <Alert
          variant="error"
          message={getPurchaseErrorMessage(receiptQuery.error) ?? "Failed to load Goods Receipt."}
        />
      )}

      {receipt && (
        <div className="flex flex-col gap-6">
          <ErrorAlert message={getPurchaseErrorMessage(acceptReceipt.error)} />

          <Card>
            <CardHeader className="flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-500/15 text-primary-400">
                  <ArrowsRightLeftIcon className="h-5 w-5" />
                </span>
                <CardTitle>{receipt.receiptNumber}</CardTitle>
                <StatusBadge status={receipt.status} />
              </div>
              <div className="flex items-center gap-2">
                {receipt.status === GoodsReceiptStatus.Received && (
                  <LoadingButton variant="ghost" size="sm" isLoading={false} onClick={openInspectDrawer}>
                    Inspect Quality
                  </LoadingButton>
                )}
                {(receipt.status === GoodsReceiptStatus.Received ||
                  receipt.status === GoodsReceiptStatus.Inspected) && (
                  <LoadingButton
                    size="sm"
                    isLoading={acceptReceipt.isPending}
                    loadingLabel="Posting…"
                    onClick={() => acceptReceipt.mutate()}
                  >
                    Accept &amp; Post Stock
                  </LoadingButton>
                )}
                {receipt.status === GoodsReceiptStatus.Accepted && (
                  <LoadingButton
                    size="sm"
                    variant="secondary"
                    isLoading={false}
                    onClick={() => {
                      const firstLine = receipt.lines[0];
                      if (firstLine && !returnLineUuid) {
                        setReturnLineUuid(firstLine.uuid);
                        setReturnQty(firstLine.quantityReceived);
                      }
                      setIsReturnOpen(true);
                    }}
                  >
                    Initiate Return
                  </LoadingButton>
                )}
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 pt-4">
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Field label="Receipt Date" value={receipt.receiptDate} />
                <Field label="Inspected At" value={receipt.inspectedAt?.slice(0, 10) ?? "—"} />
                <Field label="Accepted At" value={receipt.acceptedAt?.slice(0, 10) ?? "Pending"} />
              </dl>
              {receipt.notes && <Field label="Notes" value={receipt.notes} />}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Received Lines</CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-surface-border light:border-light-surface-border text-xs uppercase tracking-wide text-ink-muted light:text-light-ink-muted">
                      <th className="py-2 pr-4">Product</th>
                      <th className="py-2 pr-4">Warehouse</th>
                      <th className="py-2 pr-4">Received</th>
                      <th className="py-2 pr-4">Accepted</th>
                      <th className="py-2 pr-4">Rejected</th>
                      <th className="py-2 pr-4">Unit Cost</th>
                      <th className="py-2 pr-4">Batch</th>
                      <th className="py-2">Stock Movement</th>
                    </tr>
                  </thead>
                  <tbody>
                    {receipt.lines.map((line) => {
                      const product = productByUuid.get(line.productUuid);
                      const warehouse = warehouseByUuid.get(line.warehouseUuid);
                      return (
                        <tr
                          key={line.uuid}
                          className="border-b border-surface-border/60 light:border-light-surface-border/60 last:border-b-0"
                        >
                          <td className="py-3 pr-4">
                            {product ? `${product.productCode} — ${product.name}` : line.productUuid}
                          </td>
                          <td className="py-3 pr-4">{warehouse ? warehouse.warehouseCode : line.warehouseUuid}</td>
                          <td className="py-3 pr-4">{line.quantityReceived}</td>
                          <td className="py-3 pr-4">{line.quantityAccepted}</td>
                          <td className="py-3 pr-4">{line.quantityRejected}</td>
                          <td className="py-3 pr-4">{line.unitCost}</td>
                          <td className="py-3 pr-4">{line.batchNumber ?? "—"}</td>
                          <td className="py-3">{line.stockMovementUuid ?? "—"}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {(purchaseReturnsQuery.data ?? []).length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Purchase Returns</CardTitle>
              </CardHeader>
              <CardContent className="pt-4">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-surface-border light:border-light-surface-border text-xs uppercase tracking-wide text-ink-muted light:text-light-ink-muted">
                        <th className="py-2 pr-4">Return #</th>
                        <th className="py-2 pr-4">Reason</th>
                        <th className="py-2 pr-4">Status</th>
                        <th className="py-2 pr-4">Return Date</th>
                        <th className="py-2">Debit Note</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(purchaseReturnsQuery.data ?? []).map((ret) => (
                        <tr
                          key={ret.uuid}
                          onClick={() => router.push(`/purchase-returns/${ret.uuid}`)}
                          className="cursor-pointer border-b border-surface-border/60 light:border-light-surface-border/60 last:border-b-0 hover:bg-surface-hover/50"
                        >
                          <td className="py-3 pr-4 font-medium">{ret.returnNumber}</td>
                          <td className="py-3 pr-4">{ret.reason.replace(/_/g, " ")}</td>
                          <td className="py-3 pr-4">
                            <StatusBadge status={ret.status} />
                          </td>
                          <td className="py-3 pr-4">{ret.returnDate}</td>
                          <td className="py-3">{ret.debitNoteUuid ?? "Pending"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}

      <Drawer
        isOpen={isInspectOpen}
        onClose={() => setIsInspectOpen(false)}
        title="Quality Inspection"
        description="Accepted + rejected must equal received quantity (GRC-003). Rejected units are never added to sellable Stock."
      >
        {receipt && (
          <form
            className="flex flex-col gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              inspectReceipt.mutate(
                {
                  lines: receipt.lines.map((line) => ({
                    goodsReceiptLineUuid: line.uuid,
                    quantityAccepted: (acceptedByLine[line.uuid] ?? "0").trim(),
                    quantityRejected: (rejectedByLine[line.uuid] ?? "0").trim(),
                    inspectionNotes: (notesByLine[line.uuid] ?? "").trim() || null,
                  })),
                },
                { onSuccess: () => setIsInspectOpen(false) },
              );
            }}
          >
            <ErrorAlert message={getPurchaseErrorMessage(inspectReceipt.error)} />
            {receipt.lines.map((line) => {
              const product = productByUuid.get(line.productUuid);
              return (
                <div
                  key={line.uuid}
                  className="flex flex-col gap-2 rounded-lg border border-surface-border light:border-light-surface-border p-3"
                >
                  <p className="text-sm font-medium">
                    {product ? `${product.productCode} — ${product.name}` : line.productUuid} (received{" "}
                    {line.quantityReceived})
                  </p>
                  <TextInput
                    label="Accepted Qty"
                    value={acceptedByLine[line.uuid] ?? "0"}
                    onChange={(e) => setAcceptedByLine((prev) => ({ ...prev, [line.uuid]: e.target.value }))}
                    required
                  />
                  <TextInput
                    label="Rejected Qty"
                    value={rejectedByLine[line.uuid] ?? "0"}
                    onChange={(e) => setRejectedByLine((prev) => ({ ...prev, [line.uuid]: e.target.value }))}
                    required
                  />
                  <TextInput
                    label="Inspection Notes"
                    value={notesByLine[line.uuid] ?? ""}
                    onChange={(e) => setNotesByLine((prev) => ({ ...prev, [line.uuid]: e.target.value }))}
                  />
                </div>
              );
            })}
            <LoadingButton type="submit" isLoading={inspectReceipt.isPending} loadingLabel="Saving…" className="w-full">
              Save Inspection
            </LoadingButton>
          </form>
        )}
      </Drawer>

      <Drawer
        isOpen={isReturnOpen}
        onClose={() => setIsReturnOpen(false)}
        title="Initiate Purchase Return"
        description={`Return defective or excess goods against ${receipt?.receiptNumber ?? "this Goods Receipt"} (PRT-001).`}
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            createPurchaseReturn.mutate(
              {
                goodsReceiptUuid,
                purchaseInvoiceUuid: returnInvoiceUuid || null,
                returnNumber: returnNumber.trim(),
                returnDate,
                reason: returnReason as PurchaseReturnReason,
                notes: returnNotes.trim() || null,
                lines: [{ goodsReceiptLineUuid: returnLineUuid, quantityReturned: returnQty.trim() }],
              },
              {
                onSuccess: (created) => {
                  setIsReturnOpen(false);
                  router.push(`/purchase-returns/${created.uuid}`);
                },
              },
            );
          }}
        >
          <ErrorAlert message={getPurchaseErrorMessage(createPurchaseReturn.error)} />
          <TextInput
            label="Return Number"
            placeholder="PRT-2027-001"
            value={returnNumber}
            onChange={(e) => setReturnNumber(e.target.value)}
            required
          />
          <TextInput
            label="Return Date"
            type="date"
            value={returnDate}
            onChange={(e) => setReturnDate(e.target.value)}
            required
          />
          <Select
            label="Reason"
            placeholder="Select reason"
            options={RETURN_REASON_OPTIONS}
            value={returnReason}
            onChange={setReturnReason}
          />
          <Select
            label="Purchase Invoice (optional, for Debit Note)"
            placeholder="Select Posted / Partially Paid Bill"
            options={eligibleInvoiceOptions}
            value={returnInvoiceUuid}
            onChange={setReturnInvoiceUuid}
          />
          <Select
            label="Goods Receipt Line"
            placeholder="Select received line"
            options={lineOptions}
            value={returnLineUuid}
            onChange={(value) => {
              setReturnLineUuid(value);
              const matched = receipt?.lines.find((l) => l.uuid === value);
              if (matched) setReturnQty(matched.quantityReceived);
            }}
          />
          <TextInput
            label="Quantity to Return"
            value={returnQty}
            onChange={(e) => setReturnQty(e.target.value)}
            required
          />
          <TextInput
            label="Notes"
            placeholder="Optional defect or over-shipment details"
            value={returnNotes}
            onChange={(e) => setReturnNotes(e.target.value)}
          />
          <LoadingButton
            type="submit"
            isLoading={createPurchaseReturn.isPending}
            disabled={!returnNumber.trim() || !returnLineUuid || !returnQty.trim()}
            loadingLabel="Initiating…"
            className="w-full"
          >
            Initiate Purchase Return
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
