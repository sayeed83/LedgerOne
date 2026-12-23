"use client";

import { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  SalesOrderStatus,
  type CurrencyResponseDto,
  type ProductResponseDto,
} from "@ledgerone/shared-types";
import {
  Alert,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  Drawer,
  ErrorAlert,
  ListIcon,
  LoadingButton,
  PencilIcon,
  Skeleton,
  TextInput,
} from "@ledgerone/ui";
import * as accountingService from "@/services/accounting.service";
import * as inventoryService from "@/services/inventory.service";
import type { ApiError } from "@/services/api-client";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { SalesOrderForm } from "../components/SalesOrderForm";
import {
  useCancelSalesOrder,
  useCompanyWarehouses,
  useConfirmSalesOrder,
  useSalesOrder,
  useUpdateSalesOrder,
} from "../hooks/use-sales-orders";
import { useCreateDelivery } from "../hooks/use-deliveries";
import { useCreateInvoice } from "../hooks/use-invoices";
import { getSalesErrorMessage } from "../utils/sales-error-messages";

const UNCHANGED_CUSTOMER_PLACEHOLDER = "00000000-0000-0000-0000-000000000000";

export function SalesOrderDetailScreen() {
  const router = useRouter();
  const params = useParams<{ salesOrderUuid: string }>();
  const salesOrderUuid = params.salesOrderUuid;

  const orderQuery = useSalesOrder(salesOrderUuid);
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

  const updateOrder = useUpdateSalesOrder(companyUuid, salesOrderUuid);
  const confirmOrder = useConfirmSalesOrder(companyUuid, salesOrderUuid);
  const cancelOrder = useCancelSalesOrder(companyUuid, salesOrderUuid);
  const createDelivery = useCreateDelivery(companyUuid, salesOrderUuid);
  const createInvoice = useCreateInvoice(companyUuid, salesOrderUuid);

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isCancelOpen, setIsCancelOpen] = useState(false);
  const [isDeliveryOpen, setIsDeliveryOpen] = useState(false);
  const [isInvoiceOpen, setIsInvoiceOpen] = useState(false);
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [invoicePostingDate, setInvoicePostingDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [invoiceTaxRate, setInvoiceTaxRate] = useState("0");
  const [invoiceQuantities, setInvoiceQuantities] = useState<Record<string, string>>({});
  const [deliveryNumber, setDeliveryNumber] = useState("");
  const [deliveryDate, setDeliveryDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [carrierName, setCarrierName] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [deliveryQuantities, setDeliveryQuantities] = useState<Record<string, string>>({});
  const [allowCreditOverride, setAllowCreditOverride] = useState(false);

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
  const actionError = confirmOrder.error ?? cancelOrder.error;
  const canDeliver =
    order?.status === SalesOrderStatus.Confirmed || order?.status === SalesOrderStatus.PartiallyDelivered;
  const canInvoice =
    order?.status === SalesOrderStatus.Confirmed ||
    order?.status === SalesOrderStatus.PartiallyDelivered ||
    order?.status === SalesOrderStatus.Delivered;
  const canCancel =
    order?.status === SalesOrderStatus.Draft ||
    order?.status === SalesOrderStatus.Confirmed ||
    order?.status === SalesOrderStatus.PartiallyDelivered;

  return (
    <div>
      <PageHeader
        title="Sales Order"
        description="Order commitment, Stock reservation, and delivery/invoicing quantities (Ch.48)."
        actions={
          <LoadingButton variant="ghost" size="sm" isLoading={false} onClick={() => router.push("/sales-orders")}>
            Back to Sales Orders
          </LoadingButton>
        }
      />

      {orderQuery.isLoading && (
        <Card>
          <CardContent className="flex flex-col gap-3 pt-6">
            <Skeleton variant="text" className="w-1/3" />
          </CardContent>
        </Card>
      )}

      {orderQuery.isError && (
        <Alert variant="error" message={getSalesErrorMessage(orderQuery.error) ?? "Failed to load Sales Order."} />
      )}

      {order && (
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader className="flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-500/15 text-primary-400">
                  <ListIcon className="h-5 w-5" />
                </span>
                <CardTitle>{order.orderNumber}</CardTitle>
                <StatusBadge status={order.status} />
              </div>
              {order.status === SalesOrderStatus.Draft && (
                <LoadingButton
                  variant="secondary"
                  size="sm"
                  isLoading={false}
                  leadingIcon={<PencilIcon className="h-4 w-4" />}
                  onClick={() => setIsEditOpen(true)}
                >
                  Edit
                </LoadingButton>
              )}
            </CardHeader>
            <CardContent className="flex flex-col gap-4 pt-4">
              {actionError && <Alert variant="error" message={getSalesErrorMessage(actionError) ?? "Action failed."} />}
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Field label="Currency" value={currencyLabel} />
                <Field label="Order Date" value={order.orderDate} />
                <Field label="Requested Delivery Date" value={order.requestedDeliveryDate} />
              </dl>
              {order.notes && <Field label="Notes" value={order.notes} />}

              <div className="flex flex-wrap items-center gap-3 border-t border-surface-border light:border-light-surface-border pt-4">
                {order.status === SalesOrderStatus.Draft && (
                  <>
                    <label className="flex items-center gap-2 text-xs text-ink-muted light:text-light-ink-muted">
                      <input
                        type="checkbox"
                        checked={allowCreditOverride}
                        onChange={(e) => setAllowCreditOverride(e.target.checked)}
                      />
                      Allow credit-limit override (requires permission)
                    </label>
                    <LoadingButton
                      size="sm"
                      isLoading={confirmOrder.isPending}
                      onClick={() => confirmOrder.mutate({ allowCreditOverride })}
                    >
                      Confirm &amp; Reserve Stock
                    </LoadingButton>
                  </>
                )}
                {canDeliver && (
                  <LoadingButton
                    size="sm"
                    isLoading={false}
                    onClick={() => {
                      const defaults: Record<string, string> = {};
                      for (const line of order.lines) {
                        const rem = Math.max(0, Number(line.quantityOrdered) - Number(line.quantityDelivered));
                        defaults[line.uuid] = rem > 0 ? String(rem) : "0";
                      }
                      setDeliveryQuantities(defaults);
                      setDeliveryNumber(`DLV-${order.orderNumber}`.slice(0, 50));
                      setIsDeliveryOpen(true);
                    }}
                  >
                    Create Delivery
                  </LoadingButton>
                )}
                {canInvoice && (
                  <LoadingButton
                    variant="secondary"
                    size="sm"
                    isLoading={false}
                    onClick={() => {
                      const defaults: Record<string, string> = {};
                      for (const line of order.lines) {
                        const rem = Math.max(0, Number(line.quantityOrdered) - Number(line.quantityInvoiced));
                        defaults[line.uuid] = rem > 0 ? String(rem) : "0";
                      }
                      setInvoiceQuantities(defaults);
                      setInvoiceNumber(`INV-${order.orderNumber}`.slice(0, 50));
                      setIsInvoiceOpen(true);
                    }}
                  >
                    Create Invoice
                  </LoadingButton>
                )}
                {canCancel && (
                  <LoadingButton variant="danger" size="sm" isLoading={false} onClick={() => setIsCancelOpen(true)}>
                    Cancel Order
                  </LoadingButton>
                )}
              </div>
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
                      <th className="py-2 pr-4">Delivered</th>
                      <th className="py-2 pr-4">Invoiced</th>
                      <th className="py-2 pr-4">Unit Price</th>
                      <th className="py-2">Description</th>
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
                          <td className="py-3 pr-4">{line.quantityDelivered}</td>
                          <td className="py-3 pr-4">{line.quantityInvoiced}</td>
                          <td className="py-3 pr-4 font-medium">{line.unitPrice}</td>
                          <td className="py-3">{line.description ?? "—"}</td>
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
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        title="Edit Draft Sales Order"
        description="Only Draft Sales Orders may be edited."
      >
        {order && (
          <SalesOrderForm
            isEditing
            companyUuid={order.companyUuid}
            defaultValues={{
              companyUuid: order.companyUuid,
              customerUuid: UNCHANGED_CUSTOMER_PLACEHOLDER,
              orderNumber: order.orderNumber,
              currencyUuid: order.currencyUuid,
              orderDate: order.orderDate,
              requestedDeliveryDate: order.requestedDeliveryDate,
              notes: order.notes ?? "",
              lines: order.lines.map((line) => ({
                productUuid: line.productUuid,
                warehouseUuid: line.warehouseUuid,
                quantityOrdered: line.quantityOrdered,
                unitPrice: line.unitPrice,
                description: line.description ?? "",
              })),
            }}
            submitLabel="Save Changes"
            isSubmitting={updateOrder.isPending}
            serverError={getSalesErrorMessage(updateOrder.error)}
            onSubmit={(values) =>
              updateOrder.mutate(
                {
                  currencyUuid: values.currencyUuid,
                  orderDate: values.orderDate,
                  requestedDeliveryDate: values.requestedDeliveryDate,
                  notes: values.notes || null,
                  lines: values.lines.map((line) => ({
                    productUuid: line.productUuid,
                    warehouseUuid: line.warehouseUuid,
                    quantityOrdered: line.quantityOrdered,
                    unitPrice: line.unitPrice,
                    description: line.description || null,
                  })),
                },
                { onSuccess: () => setIsEditOpen(false) },
              )
            }
          />
        )}
      </Drawer>

      <ConfirmDialog
        isOpen={isCancelOpen}
        onClose={() => setIsCancelOpen(false)}
        onConfirm={() => cancelOrder.mutate(undefined, { onSuccess: () => setIsCancelOpen(false) })}
        title="Cancel this Sales Order?"
        description="Confirmed and partially delivered orders will immediately release their unfulfilled Stock reservation (SO-004)."
        confirmLabel="Cancel Order"
        isDestructive
        isConfirming={cancelOrder.isPending}
      />

      <Drawer
        isOpen={isDeliveryOpen}
        onClose={() => setIsDeliveryOpen(false)}
        title="Prepare Delivery"
        description="Specify quantities to ship (capped at remaining undelivered order quantity, DLV-001)."
      >
        {order && (
          <form
            className="flex flex-col gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              const lines = order.lines
                .map((line) => ({
                  salesOrderLineUuid: line.uuid,
                  quantity: (deliveryQuantities[line.uuid] ?? "0").trim(),
                }))
                .filter((item) => Number(item.quantity) > 0);
              createDelivery.mutate(
                {
                  salesOrderUuid: order.uuid,
                  deliveryNumber: deliveryNumber.trim(),
                  deliveryDate,
                  carrierName: carrierName.trim() || null,
                  trackingNumber: trackingNumber.trim() || null,
                  lines,
                },
                {
                  onSuccess: (created) => {
                    setIsDeliveryOpen(false);
                    router.push(`/deliveries/${created.uuid}`);
                  },
                },
              );
            }}
          >
            <ErrorAlert message={getSalesErrorMessage(createDelivery.error)} />
            <TextInput label="Delivery Number" value={deliveryNumber} onChange={(e) => setDeliveryNumber(e.target.value)} />
            <TextInput label="Delivery Date" type="date" value={deliveryDate} onChange={(e) => setDeliveryDate(e.target.value)} />
            <TextInput label="Carrier (optional)" value={carrierName} onChange={(e) => setCarrierName(e.target.value)} />
            <TextInput label="Tracking # (optional)" value={trackingNumber} onChange={(e) => setTrackingNumber(e.target.value)} />
            <div className="flex flex-col gap-3 border-t border-surface-border light:border-light-surface-border pt-3">
              {order.lines.map((line) => {
                const product = productByUuid.get(line.productUuid);
                return (
                  <TextInput
                    key={line.uuid}
                    label={`${product ? product.productCode : line.productUuid} (ordered ${line.quantityOrdered}, delivered ${line.quantityDelivered})`}
                    value={deliveryQuantities[line.uuid] ?? "0"}
                    onChange={(e) =>
                      setDeliveryQuantities((current) => ({ ...current, [line.uuid]: e.target.value }))
                    }
                  />
                );
              })}
            </div>
            <LoadingButton type="submit" isLoading={createDelivery.isPending} loadingLabel="Preparing…" className="w-full">
              Prepare Delivery
            </LoadingButton>
          </form>
        )}
      </Drawer>

      <Drawer
        isOpen={isInvoiceOpen}
        onClose={() => setIsInvoiceOpen(false)}
        title="Prepare Sales Invoice"
        description="Creates a Draft Invoice capped at remaining uninvoiced quantity (INV-001). Post it to generate the Journal Entry."
      >
        {order && (
          <form
            className="flex flex-col gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              const lines = order.lines
                .map((line) => ({
                  salesOrderLineUuid: line.uuid,
                  quantity: (invoiceQuantities[line.uuid] ?? "0").trim(),
                  taxRate: invoiceTaxRate.trim() || "0",
                }))
                .filter((item) => Number(item.quantity) > 0);
              createInvoice.mutate(
                {
                  salesOrderUuid: order.uuid,
                  invoiceNumber: invoiceNumber.trim(),
                  postingDate: invoicePostingDate,
                  lines,
                },
                {
                  onSuccess: (created) => {
                    setIsInvoiceOpen(false);
                    router.push(`/invoices/${created.uuid}`);
                  },
                },
              );
            }}
          >
            <ErrorAlert message={getSalesErrorMessage(createInvoice.error)} />
            <TextInput label="Invoice Number" value={invoiceNumber} onChange={(e) => setInvoiceNumber(e.target.value)} />
            <TextInput label="Posting Date" type="date" value={invoicePostingDate} onChange={(e) => setInvoicePostingDate(e.target.value)} />
            <TextInput label="Tax Rate (%)" value={invoiceTaxRate} onChange={(e) => setInvoiceTaxRate(e.target.value)} />
            <div className="flex flex-col gap-3 border-t border-surface-border light:border-light-surface-border pt-3">
              {order.lines.map((line) => {
                const product = productByUuid.get(line.productUuid);
                return (
                  <TextInput
                    key={line.uuid}
                    label={`${product ? product.productCode : line.productUuid} (ordered ${line.quantityOrdered}, invoiced ${line.quantityInvoiced})`}
                    value={invoiceQuantities[line.uuid] ?? "0"}
                    onChange={(e) =>
                      setInvoiceQuantities((current) => ({ ...current, [line.uuid]: e.target.value }))
                    }
                  />
                );
              })}
            </div>
            <LoadingButton type="submit" isLoading={createInvoice.isPending} loadingLabel="Creating…" className="w-full">
              Create Draft Invoice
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
