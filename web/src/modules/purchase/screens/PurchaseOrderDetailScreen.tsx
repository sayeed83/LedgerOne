"use client";

import { useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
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
  ErrorAlert,
  ListIcon,
  LoadingButton,
  Skeleton,
} from "@ledgerone/ui";
import * as accountingService from "@/services/accounting.service";
import * as inventoryService from "@/services/inventory.service";
import type { ApiError } from "@/services/api-client";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useCompanyWarehouses } from "@/modules/sales/hooks/use-sales-orders";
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
        </div>
      )}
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
