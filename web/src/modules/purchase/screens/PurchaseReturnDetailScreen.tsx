"use client";

import { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  PurchaseInvoiceStatus,
  PurchaseReturnStatus,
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
import { usePurchaseInvoicesByCompany } from "../hooks/use-purchase-invoices";
import {
  useCompletePurchaseReturn,
  usePurchaseReturn,
  useShipPurchaseReturn,
} from "../hooks/use-purchase-returns";
import { getPurchaseErrorMessage } from "../utils/purchase-error-messages";

export function PurchaseReturnDetailScreen() {
  const router = useRouter();
  const params = useParams<{ purchaseReturnUuid: string }>();
  const purchaseReturnUuid = params.purchaseReturnUuid;

  const returnQuery = usePurchaseReturn(purchaseReturnUuid);
  const companyUuid = returnQuery.data?.companyUuid ?? "";

  const productsQuery = useQuery<ProductResponseDto[], ApiError>({
    queryKey: ["inventory", "products", "for-select", companyUuid],
    queryFn: () => inventoryService.listProductsByCompany(companyUuid),
    enabled: Boolean(companyUuid),
  });
  const warehousesQuery = useCompanyWarehouses(companyUuid || null);
  const invoicesQuery = usePurchaseInvoicesByCompany(companyUuid || null);

  const shipReturn = useShipPurchaseReturn(companyUuid, purchaseReturnUuid);
  const completeReturn = useCompletePurchaseReturn(companyUuid, purchaseReturnUuid);

  const [isCompleteOpen, setIsCompleteOpen] = useState(false);
  const [debitNoteNumber, setDebitNoteNumber] = useState("");
  const [purchaseInvoiceUuid, setPurchaseInvoiceUuid] = useState("");

  const productByUuid = useMemo(
    () => new Map((productsQuery.data ?? []).map((p) => [p.uuid, p])),
    [productsQuery.data],
  );
  const warehouseByUuid = useMemo(
    () => new Map((warehousesQuery.data ?? []).map((w) => [w.uuid, w])),
    [warehousesQuery.data],
  );
  const eligibleInvoiceOptions = useMemo(
    () =>
      (invoicesQuery.data ?? [])
        .filter(
          (i) =>
            i.status === PurchaseInvoiceStatus.Posted ||
            i.status === PurchaseInvoiceStatus.PartiallyPaid,
        )
        .map((i) => ({
          value: i.uuid,
          label: `${i.invoiceNumber} (total ${i.totalAmount})`,
        })),
    [invoicesQuery.data],
  );

  const purchaseReturn = returnQuery.data;

  return (
    <div>
      <PageHeader
        title="Purchase Return"
        description="Ship returned goods back to Vendor (PRT-002) and generate the linked Debit Note (PRT-003, Ch.60)."
        actions={
          <LoadingButton variant="ghost" size="sm" isLoading={false} onClick={() => router.push("/purchase-returns")}>
            Back to Purchase Returns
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
          message={getPurchaseErrorMessage(returnQuery.error) ?? "Failed to load Purchase Return."}
        />
      )}

      {purchaseReturn && (
        <div className="flex flex-col gap-6">
          <ErrorAlert message={getPurchaseErrorMessage(shipReturn.error)} />

          <Card>
            <CardHeader className="flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-500/15 text-primary-400">
                  <ArrowsRightLeftIcon className="h-5 w-5" />
                </span>
                <CardTitle>{purchaseReturn.returnNumber}</CardTitle>
                <StatusBadge status={purchaseReturn.status} />
              </div>
              <div className="flex items-center gap-2">
                {purchaseReturn.status === PurchaseReturnStatus.Initiated && (
                  <LoadingButton
                    size="sm"
                    isLoading={shipReturn.isPending}
                    loadingLabel="Shipping…"
                    onClick={() => shipReturn.mutate()}
                  >
                    Ship &amp; Issue Stock
                  </LoadingButton>
                )}
                {purchaseReturn.status === PurchaseReturnStatus.Shipped && (
                  <LoadingButton size="sm" isLoading={false} onClick={() => setIsCompleteOpen(true)}>
                    Complete &amp; Create Debit Note
                  </LoadingButton>
                )}
                {purchaseReturn.debitNoteUuid && (
                  <LoadingButton
                    size="sm"
                    variant="secondary"
                    isLoading={false}
                    onClick={() => router.push(`/debit-notes/${purchaseReturn.debitNoteUuid}`)}
                  >
                    View Debit Note
                  </LoadingButton>
                )}
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 pt-4">
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                <Field label="Reason" value={purchaseReturn.reason.replace(/_/g, " ")} />
                <Field label="Return Date" value={purchaseReturn.returnDate} />
                <Field label="Shipped At" value={purchaseReturn.shippedAt?.slice(0, 10) ?? "Pending"} />
                <Field label="Completed At" value={purchaseReturn.completedAt?.slice(0, 10) ?? "Pending"} />
                <Field label="Debit Note" value={purchaseReturn.debitNoteUuid ?? "Not generated yet"} />
              </dl>
              {purchaseReturn.notes && <Field label="Notes" value={purchaseReturn.notes} />}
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
                      <th className="py-2 pr-4">Warehouse</th>
                      <th className="py-2 pr-4">Qty Returned</th>
                      <th className="py-2 pr-4">Unit Cost</th>
                      <th className="py-2 pr-4">Stock Movement</th>
                      <th className="py-2">Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {purchaseReturn.lines.map((line) => {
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
                          <td className="py-3 pr-4">{line.quantityReturned}</td>
                          <td className="py-3 pr-4">{line.unitCost}</td>
                          <td className="py-3 pr-4">{line.stockMovementUuid ?? "—"}</td>
                          <td className="py-3">{line.lineNotes ?? "—"}</td>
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
        isOpen={isCompleteOpen}
        onClose={() => setIsCompleteOpen(false)}
        title="Complete Purchase Return"
        description="Generates a linked Draft Debit Note for the returned quantity against the selected Purchase Invoice (PRT-003)."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            completeReturn.mutate(
              {
                debitNoteNumber: debitNoteNumber.trim(),
                purchaseInvoiceUuid: purchaseInvoiceUuid || null,
              },
              {
                onSuccess: () => setIsCompleteOpen(false),
              },
            );
          }}
        >
          <ErrorAlert message={getPurchaseErrorMessage(completeReturn.error)} />
          <TextInput
            label="Debit Note Number"
            placeholder="DBN-2027-001"
            value={debitNoteNumber}
            onChange={(e) => setDebitNoteNumber(e.target.value)}
            required
          />
          <Select
            label="Purchase Invoice (optional if already linked)"
            placeholder="Select Posted / Partially Paid Bill"
            options={eligibleInvoiceOptions}
            value={purchaseInvoiceUuid}
            onChange={setPurchaseInvoiceUuid}
          />
          <LoadingButton
            type="submit"
            isLoading={completeReturn.isPending}
            disabled={!debitNoteNumber.trim()}
            loadingLabel="Completing…"
            className="w-full"
          >
            Complete &amp; Generate Debit Note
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
