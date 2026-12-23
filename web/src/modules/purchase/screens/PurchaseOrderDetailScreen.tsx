"use client";

import { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  GoodsReceiptStatus,
  ItcEligibility,
  PurchaseOrderStatus,
  type CurrencyResponseDto,
  type ProductResponseDto,
} from "@ledgerone/shared-types";
import {
  Alert,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Drawer,
  ErrorAlert,
  ListIcon,
  LoadingButton,
  Select,
  Skeleton,
  TextInput,
} from "@ledgerone/ui";
import * as accountingService from "@/services/accounting.service";
import * as inventoryService from "@/services/inventory.service";
import type { ApiError } from "@/services/api-client";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useCompanyWarehouses } from "@/modules/sales/hooks/use-sales-orders";
import { useCreateGoodsReceipt, useGoodsReceiptsByCompany } from "../hooks/use-goods-receipts";
import { useCreatePurchaseInvoice, usePurchaseInvoicesByCompany } from "../hooks/use-purchase-invoices";
import { useCancelPurchaseOrder, useConfirmPurchaseOrder, usePurchaseOrder } from "../hooks/use-purchase-orders";
import { getPurchaseErrorMessage } from "../utils/purchase-error-messages";

export function PurchaseOrderDetailScreen() {
  const router = useRouter();
  const params = useParams<{ purchaseOrderUuid: string }>();
  const purchaseOrderUuid = params.purchaseOrderUuid;

  const orderQuery = usePurchaseOrder(purchaseOrderUuid);
  const companyUuid = orderQuery.data?.companyUuid ?? "";

  const currenciesQuery = useQuery<CurrencyResponseDto[], ApiError>({
    queryKey: ["accounting", "currencies", "for-select"],
    queryFn: () => accountingService.listCurrencies(),
  });
  const productsQuery = useQuery<ProductResponseDto[], ApiError>({
    queryKey: ["inventory", "products", "for-select", companyUuid],
    queryFn: () => inventoryService.listProductsByCompany(companyUuid),
    enabled: Boolean(companyUuid),
  });
  const warehousesQuery = useCompanyWarehouses(companyUuid || null);

  const confirmOrder = useConfirmPurchaseOrder(companyUuid, purchaseOrderUuid);
  const cancelOrder = useCancelPurchaseOrder(companyUuid, purchaseOrderUuid);
  const createReceipt = useCreateGoodsReceipt(companyUuid, purchaseOrderUuid);
  const receiptsQuery = useGoodsReceiptsByCompany(companyUuid || null, purchaseOrderUuid);
  const createInvoice = useCreatePurchaseInvoice(companyUuid, purchaseOrderUuid);
  const invoicesQuery = usePurchaseInvoicesByCompany(companyUuid || null, purchaseOrderUuid);

  const [isReceiveOpen, setIsReceiveOpen] = useState(false);
  const [receiptNumber, setReceiptNumber] = useState("");
  const [receiptDate, setReceiptDate] = useState(new Date().toISOString().slice(0, 10));
  const [receiveQuantities, setReceiveQuantities] = useState<Record<string, string>>({});

  const [isInvoiceOpen, setIsInvoiceOpen] = useState(false);
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [invoicePostingDate, setInvoicePostingDate] = useState(new Date().toISOString().slice(0, 10));
  const [invoiceGrnUuid, setInvoiceGrnUuid] = useState("");
  const [invoiceTaxRate, setInvoiceTaxRate] = useState("18");
  const [invoiceIsReverseCharge, setInvoiceIsReverseCharge] = useState(false);
  const [invoiceItcEligibility, setInvoiceItcEligibility] = useState<string>(ItcEligibility.Eligible);
  const [invoiceItcEligiblePercent, setInvoiceItcEligiblePercent] = useState("100");
  const [invoiceTaxDocumentRef, setInvoiceTaxDocumentRef] = useState("");
  const [invoiceIsTaxDocCompliant, setInvoiceIsTaxDocCompliant] = useState(true);
  const [invoiceQuantities, setInvoiceQuantities] = useState<Record<string, string>>({});
  const [invoicePrices, setInvoicePrices] = useState<Record<string, string>>({});

  const acceptedGrnOptions = useMemo(
    () =>
      (receiptsQuery.data ?? [])
        .filter((g) => g.status === GoodsReceiptStatus.Accepted)
        .map((g) => ({ value: g.uuid, label: `${g.receiptNumber} (${g.receiptDate})` })),
    [receiptsQuery.data],
  );

  const currencyLabel = useMemo(() => {
    const uuid = orderQuery.data?.currencyUuid;
    if (!uuid) return "—";
    const match = (currenciesQuery.data ?? []).find((c) => c.uuid === uuid);
    return match ? `${match.isoCode} — ${match.name}` : uuid;
  }, [currenciesQuery.data, orderQuery.data?.currencyUuid]);

  const productByUuid = useMemo(
    () => new Map((productsQuery.data ?? []).map((p) => [p.uuid, p])),
    [productsQuery.data],
  );
  const warehouseByUuid = useMemo(
    () => new Map((warehousesQuery.data ?? []).map((w) => [w.uuid, w])),
    [warehousesQuery.data],
  );

  const order = orderQuery.data;

  return (
    <div>
      <PageHeader
        title="Purchase Order"
        description="Binding Vendor commitment tracking independent received and invoiced quantities (Ch.56, PO-003)."
        actions={
          <LoadingButton variant="ghost" size="sm" isLoading={false} onClick={() => router.push("/purchase-orders")}>
            Back to Purchase Orders
          </LoadingButton>
        }
      />

      {orderQuery.isLoading && (
        <Card>
          <CardContent className="pt-6">
            <Skeleton variant="text" className="w-1/3" />
          </CardContent>
        </Card>
      )}

      {orderQuery.isError && (
        <Alert
          variant="error"
          message={getPurchaseErrorMessage(orderQuery.error) ?? "Failed to load Purchase Order."}
        />
      )}

      {order && (
        <div className="flex flex-col gap-6">
          <ErrorAlert message={getPurchaseErrorMessage(confirmOrder.error ?? cancelOrder.error)} />

          <Card>
            <CardHeader className="flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-500/15 text-primary-400">
                  <ListIcon className="h-5 w-5" />
                </span>
                <CardTitle>{order.orderNumber}</CardTitle>
                <StatusBadge status={order.status} />
              </div>
              {order.status === PurchaseOrderStatus.Draft && (
                <div className="flex items-center gap-2">
                  <LoadingButton
                    size="sm"
                    isLoading={confirmOrder.isPending}
                    loadingLabel="Confirming…"
                    onClick={() => confirmOrder.mutate()}
                  >
                    Confirm Order
                  </LoadingButton>
                  <LoadingButton
                    variant="ghost"
                    size="sm"
                    isLoading={cancelOrder.isPending}
                    loadingLabel="Cancelling…"
                    onClick={() => cancelOrder.mutate()}
                  >
                    Cancel
                  </LoadingButton>
                </div>
              )}
              {(order.status === PurchaseOrderStatus.Confirmed ||
                order.status === PurchaseOrderStatus.PartiallyReceived ||
                order.status === PurchaseOrderStatus.Received) && (
                <div className="flex items-center gap-2">
                  {(order.status === PurchaseOrderStatus.Confirmed ||
                    order.status === PurchaseOrderStatus.PartiallyReceived) && (
                    <LoadingButton
                      size="sm"
                      isLoading={false}
                      onClick={() => {
                        const initial: Record<string, string> = {};
                        for (const line of order.lines) {
                          const rem = Math.max(0, Number(line.quantityOrdered) - Number(line.quantityReceived));
                          initial[line.uuid] = String(rem);
                        }
                        setReceiveQuantities(initial);
                        setIsReceiveOpen(true);
                      }}
                    >
                      Receive Goods
                    </LoadingButton>
                  )}
                  <LoadingButton
                    variant="ghost"
                    size="sm"
                    isLoading={false}
                    onClick={() => {
                      const qty: Record<string, string> = {};
                      const price: Record<string, string> = {};
                      for (const line of order.lines) {
                        const rem = Math.max(0, Number(line.quantityOrdered) - Number(line.quantityInvoiced));
                        qty[line.uuid] = String(rem);
                        price[line.uuid] = line.unitPrice;
                      }
                      setInvoiceQuantities(qty);
                      setInvoicePrices(price);
                      setInvoiceGrnUuid(acceptedGrnOptions[0]?.value ?? "");
                      setIsInvoiceOpen(true);
                    }}
                  >
                    Record Bill
                  </LoadingButton>
                </div>
              )}
            </CardHeader>
            <CardContent className="flex flex-col gap-4 pt-4">
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                <Field label="Currency" value={currencyLabel} />
                <Field label="Order Date" value={order.orderDate} />
                <Field label="Expected Delivery" value={order.expectedDeliveryDate} />
                <Field label="Confirmed At" value={order.confirmedAt?.slice(0, 10) ?? "Pending"} />
                <Field label="Confirmed By" value={order.confirmedByUserUuid ?? "—"} />
              </dl>
              {order.notes && <Field label="Notes" value={order.notes} />}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Order Lines</CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-surface-border light:border-light-surface-border text-xs uppercase tracking-wide text-ink-muted light:text-light-ink-muted">
                      <th className="py-2 pr-4">Product</th>
                      <th className="py-2 pr-4">Warehouse</th>
                      <th className="py-2 pr-4">Ordered</th>
                      <th className="py-2 pr-4">Received</th>
                      <th className="py-2 pr-4">Invoiced</th>
                      <th className="py-2">Unit Price</th>
                    </tr>
                  </thead>
                  <tbody>
                    {order.lines.map((line) => {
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
                          <td className="py-3 pr-4">
                            {warehouse ? `${warehouse.warehouseCode} — ${warehouse.name}` : line.warehouseUuid}
                          </td>
                          <td className="py-3 pr-4">{line.quantityOrdered}</td>
                          <td className="py-3 pr-4">{line.quantityReceived}</td>
                          <td className="py-3 pr-4">{line.quantityInvoiced}</td>
                          <td className="py-3 font-medium">{line.unitPrice}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>

          {(receiptsQuery.data ?? []).length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Goods Receipts</CardTitle>
              </CardHeader>
              <CardContent className="pt-4">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-surface-border light:border-light-surface-border text-xs uppercase tracking-wide text-ink-muted light:text-light-ink-muted">
                        <th className="py-2 pr-4">GRN #</th>
                        <th className="py-2 pr-4">Status</th>
                        <th className="py-2">Receipt Date</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(receiptsQuery.data ?? []).map((grn) => (
                        <tr
                          key={grn.uuid}
                          onClick={() => router.push(`/goods-receipts/${grn.uuid}`)}
                          className="cursor-pointer border-b border-surface-border/60 light:border-light-surface-border/60 last:border-b-0 hover:bg-surface-hover/50"
                        >
                          <td className="py-3 pr-4 font-medium">{grn.receiptNumber}</td>
                          <td className="py-3 pr-4">
                            <StatusBadge status={grn.status} />
                          </td>
                          <td className="py-3">{grn.receiptDate}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}

          {(invoicesQuery.data ?? []).length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Purchase Invoices</CardTitle>
              </CardHeader>
              <CardContent className="pt-4">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-surface-border light:border-light-surface-border text-xs uppercase tracking-wide text-ink-muted light:text-light-ink-muted">
                        <th className="py-2 pr-4">Bill #</th>
                        <th className="py-2 pr-4">Status</th>
                        <th className="py-2 pr-4">Due Date</th>
                        <th className="py-2">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(invoicesQuery.data ?? []).map((inv) => (
                        <tr
                          key={inv.uuid}
                          onClick={() => router.push(`/purchase-invoices/${inv.uuid}`)}
                          className="cursor-pointer border-b border-surface-border/60 light:border-light-surface-border/60 last:border-b-0 hover:bg-surface-hover/50"
                        >
                          <td className="py-3 pr-4 font-medium">{inv.invoiceNumber}</td>
                          <td className="py-3 pr-4">
                            <StatusBadge status={inv.status} />
                          </td>
                          <td className="py-3 pr-4">{inv.dueDate}</td>
                          <td className="py-3">{inv.totalAmount}</td>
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
        isOpen={isReceiveOpen}
        onClose={() => setIsReceiveOpen(false)}
        title="Receive Goods"
        description="Records a Goods Receipt capped at remaining unreceived quantity (GRC-001)."
      >
        {order && (
          <form
            className="flex flex-col gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              const lines = order.lines
                .map((line) => ({
                  purchaseOrderLineUuid: line.uuid,
                  quantityReceived: (receiveQuantities[line.uuid] ?? "0").trim(),
                }))
                .filter((item) => Number(item.quantityReceived) > 0);
              createReceipt.mutate(
                {
                  purchaseOrderUuid: order.uuid,
                  receiptNumber: receiptNumber.trim(),
                  receiptDate,
                  lines,
                },
                {
                  onSuccess: (created) => {
                    setIsReceiveOpen(false);
                    router.push(`/goods-receipts/${created.uuid}`);
                  },
                },
              );
            }}
          >
            <ErrorAlert message={getPurchaseErrorMessage(createReceipt.error)} />
            <TextInput
              label="Receipt Number (GRN)"
              placeholder="GRN-2027-001"
              value={receiptNumber}
              onChange={(e) => setReceiptNumber(e.target.value)}
              required
            />
            <TextInput
              label="Receipt Date"
              type="date"
              value={receiptDate}
              onChange={(e) => setReceiptDate(e.target.value)}
              required
            />
            {order.lines.map((line) => {
              const product = productByUuid.get(line.productUuid);
              return (
                <TextInput
                  key={line.uuid}
                  label={`${product ? product.productCode : line.productUuid} (ordered ${line.quantityOrdered}, received ${line.quantityReceived})`}
                  value={receiveQuantities[line.uuid] ?? "0"}
                  onChange={(e) =>
                    setReceiveQuantities((prev) => ({ ...prev, [line.uuid]: e.target.value }))
                  }
                />
              );
            })}
            <LoadingButton
              type="submit"
              isLoading={createReceipt.isPending}
              disabled={!receiptNumber.trim()}
              loadingLabel="Creating…"
              className="w-full"
            >
              Record Goods Receipt
            </LoadingButton>
          </form>
        )}
      </Drawer>

      <Drawer
        isOpen={isInvoiceOpen}
        onClose={() => setIsInvoiceOpen(false)}
        title="Record Purchase Invoice"
        description="Creates a Draft Vendor Bill linked to this PO & Goods Receipt for three-way matching (PO-004, PIV-001)."
      >
        {order && (
          <form
            className="flex flex-col gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              const lines = order.lines
                .map((line) => ({
                  purchaseOrderLineUuid: line.uuid,
                  quantity: (invoiceQuantities[line.uuid] ?? "0").trim(),
                  unitPrice: (invoicePrices[line.uuid] ?? line.unitPrice).trim(),
                  taxRate: invoiceTaxRate.trim() || "0",
                }))
                .filter((item) => Number(item.quantity) > 0);
              createInvoice.mutate(
                {
                  purchaseOrderUuid: order.uuid,
                  goodsReceiptUuid: invoiceGrnUuid || null,
                  invoiceNumber: invoiceNumber.trim(),
                  postingDate: invoicePostingDate,
                  isReverseCharge: invoiceIsReverseCharge,
                  itcEligibility: invoiceItcEligibility as ItcEligibility,
                  itcEligiblePercent:
                    invoiceItcEligibility === ItcEligibility.Partial
                      ? invoiceItcEligiblePercent.trim()
                      : undefined,
                  taxInvoiceDocumentRef: invoiceTaxDocumentRef.trim() || null,
                  isTaxDocumentCompliant: invoiceIsTaxDocCompliant,
                  lines,
                },
                {
                  onSuccess: (created) => {
                    setIsInvoiceOpen(false);
                    router.push(`/purchase-invoices/${created.uuid}`);
                  },
                },
              );
            }}
          >
            <ErrorAlert message={getPurchaseErrorMessage(createInvoice.error)} />
            <TextInput
              label="Vendor Bill Number"
              placeholder="PINV-2027-001"
              value={invoiceNumber}
              onChange={(e) => setInvoiceNumber(e.target.value)}
              required
            />
            <TextInput
              label="Posting Date"
              type="date"
              value={invoicePostingDate}
              onChange={(e) => setInvoicePostingDate(e.target.value)}
              required
            />
            <Select
              label="Accepted Goods Receipt (for 3-way match)"
              placeholder="Select Goods Receipt"
              options={acceptedGrnOptions}
              value={invoiceGrnUuid}
              onChange={setInvoiceGrnUuid}
            />
            <TextInput
              label="Tax Rate (%)"
              value={invoiceTaxRate}
              onChange={(e) => setInvoiceTaxRate(e.target.value)}
            />
            <label className="flex items-center gap-2 text-sm text-ink light:text-light-ink cursor-pointer">
              <input
                type="checkbox"
                checked={invoiceIsReverseCharge}
                onChange={(e) => setInvoiceIsReverseCharge(e.target.checked)}
                className="h-4 w-4 rounded border-surface-border light:border-light-surface-border accent-primary-500"
              />
              <span>Reverse Charge (Ch.69, RVC-001 — self-assessed tax, not billed to Vendor AP)</span>
            </label>
            <Select
              label="Input Tax Credit Eligibility (Ch.70, ITC-001–ITC-003)"
              placeholder="Select ITC eligibility"
              options={[
                { value: ItcEligibility.Eligible, label: "Fully Eligible (100%)" },
                { value: ItcEligibility.Partial, label: "Partially Eligible (Mixed-Use)" },
                { value: ItcEligibility.Ineligible, label: "Ineligible (0% — absorb into cost)" },
              ]}
              value={invoiceItcEligibility}
              onChange={setInvoiceItcEligibility}
            />
            {invoiceItcEligibility === ItcEligibility.Partial && (
              <TextInput
                label="ITC Eligible Percentage (strictly between 0 and 100)"
                placeholder="60"
                value={invoiceItcEligiblePercent}
                onChange={(e) => setInvoiceItcEligiblePercent(e.target.value)}
                required
              />
            )}
            <TextInput
              label="Supporting Tax Invoice Document Ref (ITC-002)"
              placeholder="Optional statutory tax invoice reference"
              value={invoiceTaxDocumentRef}
              onChange={(e) => setInvoiceTaxDocumentRef(e.target.value)}
            />
            <label className="flex items-center gap-2 text-sm text-ink light:text-light-ink cursor-pointer">
              <input
                type="checkbox"
                checked={invoiceIsTaxDocCompliant}
                onChange={(e) => setInvoiceIsTaxDocCompliant(e.target.checked)}
                className="h-4 w-4 rounded border-surface-border light:border-light-surface-border accent-primary-500"
              />
              <span>Valid compliant tax invoice held (required to claim ITC, ITC-002)</span>
            </label>
            {order.lines.map((line) => {
              const product = productByUuid.get(line.productUuid);
              return (
                <div key={line.uuid} className="flex flex-col gap-2 rounded-lg border border-surface-border light:border-light-surface-border p-3">
                  <TextInput
                    label={`${product ? product.productCode : line.productUuid} Qty (ordered ${line.quantityOrdered}, invoiced ${line.quantityInvoiced})`}
                    value={invoiceQuantities[line.uuid] ?? "0"}
                    onChange={(e) => setInvoiceQuantities((prev) => ({ ...prev, [line.uuid]: e.target.value }))}
                  />
                  <TextInput
                    label="Billed Unit Price"
                    value={invoicePrices[line.uuid] ?? line.unitPrice}
                    onChange={(e) => setInvoicePrices((prev) => ({ ...prev, [line.uuid]: e.target.value }))}
                  />
                </div>
              );
            })}
            <LoadingButton
              type="submit"
              isLoading={createInvoice.isPending}
              disabled={!invoiceNumber.trim()}
              loadingLabel="Creating…"
              className="w-full"
            >
              Create Draft Bill
            </LoadingButton>
          </form>
        )}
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
