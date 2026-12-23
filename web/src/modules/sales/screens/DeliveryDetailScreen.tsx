"use client";

import { useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { DeliveryStatus, type ProductResponseDto } from "@ledgerone/shared-types";
import { Alert, Card, CardContent, CardHeader, CardTitle, ListIcon, LoadingButton, Skeleton } from "@ledgerone/ui";
import * as inventoryService from "@/services/inventory.service";
import type { ApiError } from "@/services/api-client";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useCompanyWarehouses } from "../hooks/use-sales-orders";
import { useDelivery, useDispatchDelivery, useMarkDeliveryDelivered } from "../hooks/use-deliveries";
import { getSalesErrorMessage } from "../utils/sales-error-messages";

export function DeliveryDetailScreen() {
  const router = useRouter();
  const params = useParams<{ deliveryUuid: string }>();
  const deliveryUuid = params.deliveryUuid;

  const deliveryQuery = useDelivery(deliveryUuid);
  const companyUuid = deliveryQuery.data?.companyUuid ?? "";

  const productsQuery = useQuery<ProductResponseDto[], ApiError>({
    queryKey: ["inventory", "products", "for-select", companyUuid],
    queryFn: () => inventoryService.listProductsByCompany(companyUuid),
    enabled: Boolean(companyUuid),
  });
  const warehousesQuery = useCompanyWarehouses(companyUuid || null);

  const dispatchAction = useDispatchDelivery(companyUuid, deliveryUuid);
  const deliverAction = useMarkDeliveryDelivered(companyUuid, deliveryUuid);

  const productByUuid = useMemo(
    () => new Map((productsQuery.data ?? []).map((p) => [p.uuid, p])),
    [productsQuery.data],
  );
  const warehouseByUuid = useMemo(
    () => new Map((warehousesQuery.data ?? []).map((w) => [w.uuid, w])),
    [warehousesQuery.data],
  );

  const delivery = deliveryQuery.data;
  const actionError = dispatchAction.error ?? deliverAction.error;

  return (
    <div>
      <PageHeader
        title="Delivery"
        description="Shipment dispatch, Stock Issue Movement references, and receipt confirmation (Ch.49)."
        actions={
          <LoadingButton variant="ghost" size="sm" isLoading={false} onClick={() => router.push("/deliveries")}>
            Back to Deliveries
          </LoadingButton>
        }
      />

      {deliveryQuery.isLoading && (
        <Card>
          <CardContent className="pt-6">
            <Skeleton variant="text" className="w-1/3" />
          </CardContent>
        </Card>
      )}

      {deliveryQuery.isError && (
        <Alert variant="error" message={getSalesErrorMessage(deliveryQuery.error) ?? "Failed to load Delivery."} />
      )}

      {delivery && (
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader className="flex-row items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-500/15 text-primary-400">
                <ListIcon className="h-5 w-5" />
              </span>
              <CardTitle>{delivery.deliveryNumber}</CardTitle>
              <StatusBadge status={delivery.status} />
            </CardHeader>
            <CardContent className="flex flex-col gap-4 pt-4">
              {actionError && <Alert variant="error" message={getSalesErrorMessage(actionError) ?? "Action failed."} />}
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                <Field label="Delivery Date" value={delivery.deliveryDate} />
                <Field label="Carrier" value={delivery.carrierName ?? "—"} />
                <Field label="Tracking #" value={delivery.trackingNumber ?? "—"} />
                <Field label="Shipping Address" value={delivery.shippingAddress ?? "—"} />
              </dl>
              {delivery.notes && <Field label="Notes" value={delivery.notes} />}

              <div className="flex flex-wrap gap-2 border-t border-surface-border light:border-light-surface-border pt-4">
                {delivery.status === DeliveryStatus.Prepared && (
                  <LoadingButton
                    size="sm"
                    isLoading={dispatchAction.isPending}
                    onClick={() => dispatchAction.mutate()}
                  >
                    Dispatch &amp; Issue Stock
                  </LoadingButton>
                )}
                {delivery.status === DeliveryStatus.Dispatched && (
                  <LoadingButton
                    size="sm"
                    isLoading={deliverAction.isPending}
                    onClick={() => deliverAction.mutate()}
                  >
                    Mark Delivered
                  </LoadingButton>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Delivery Lines</CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-surface-border light:border-light-surface-border text-xs uppercase tracking-wide text-ink-muted light:text-light-ink-muted">
                      <th className="py-2 pr-4">Product</th>
                      <th className="py-2 pr-4">Warehouse</th>
                      <th className="py-2 pr-4">Quantity</th>
                      <th className="py-2">Stock Movement</th>
                    </tr>
                  </thead>
                  <tbody>
                    {delivery.lines.map((line) => {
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
                          <td className="py-3 pr-4 font-medium">{line.quantity}</td>
                          <td className="py-3">{line.stockMovementUuid ?? "Pending dispatch"}</td>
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
