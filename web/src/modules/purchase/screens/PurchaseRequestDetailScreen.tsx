"use client";

import { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  PurchaseRequestStatus,
  VendorStatus,
  type CurrencyResponseDto,
  type ProductResponseDto,
} from "@ledgerone/shared-types";
import {
  Alert,
  BookOpenIcon,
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
import * as accountingService from "@/services/accounting.service";
import * as inventoryService from "@/services/inventory.service";
import type { ApiError } from "@/services/api-client";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useCompanyWarehouses } from "@/modules/sales/hooks/use-sales-orders";
import { useVendorsByCompany } from "../hooks/use-vendors";
import { useCreatePurchaseOrderFromRequest } from "../hooks/use-purchase-orders";
import {
  useApprovePurchaseRequest,
  usePurchaseRequest,
  useRejectPurchaseRequest,
  useSubmitPurchaseRequest,
} from "../hooks/use-purchase-requests";
import { getPurchaseErrorMessage } from "../utils/purchase-error-messages";

export function PurchaseRequestDetailScreen() {
  const router = useRouter();
  const params = useParams<{ purchaseRequestUuid: string }>();
  const purchaseRequestUuid = params.purchaseRequestUuid;

  const requestQuery = usePurchaseRequest(purchaseRequestUuid);
  const companyUuid = requestQuery.data?.companyUuid ?? "";

  const productsQuery = useQuery<ProductResponseDto[], ApiError>({
    queryKey: ["inventory", "products", "for-select", companyUuid],
    queryFn: () => inventoryService.listProductsByCompany(companyUuid),
    enabled: Boolean(companyUuid),
  });

  const submitRequest = useSubmitPurchaseRequest(companyUuid, purchaseRequestUuid);
  const approveRequest = useApprovePurchaseRequest(companyUuid, purchaseRequestUuid);
  const rejectRequest = useRejectPurchaseRequest(companyUuid, purchaseRequestUuid);
  const convertToOrder = useCreatePurchaseOrderFromRequest(companyUuid, purchaseRequestUuid);
  const vendorsQuery = useVendorsByCompany(companyUuid || null);
  const warehousesQuery = useCompanyWarehouses(companyUuid || null);
  const currenciesQuery = useQuery<CurrencyResponseDto[], ApiError>({
    queryKey: ["accounting", "currencies", "for-select"],
    queryFn: () => accountingService.listCurrencies(),
  });

  const [isRejectOpen, setIsRejectOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [isConvertOpen, setIsConvertOpen] = useState(false);
  const [poNumber, setPoNumber] = useState("");
  const [poVendorUuid, setPoVendorUuid] = useState("");
  const [poWarehouseUuid, setPoWarehouseUuid] = useState("");
  const [poCurrencyUuid, setPoCurrencyUuid] = useState("");
  const [poExpectedDate, setPoExpectedDate] = useState(new Date().toISOString().slice(0, 10));

  const activeVendorOptions = useMemo(
    () =>
      (vendorsQuery.data ?? [])
        .filter((v) => v.status === VendorStatus.Active)
        .map((v) => ({ value: v.uuid, label: v.name })),
    [vendorsQuery.data],
  );
  const warehouseOptions = useMemo(
    () => (warehousesQuery.data ?? []).map((w) => ({ value: w.uuid, label: `${w.warehouseCode} — ${w.name}` })),
    [warehousesQuery.data],
  );
  const currencyOptions = useMemo(
    () => (currenciesQuery.data ?? []).map((c) => ({ value: c.uuid, label: `${c.isoCode} — ${c.name}` })),
    [currenciesQuery.data],
  );

  const productByUuid = useMemo(
    () => new Map((productsQuery.data ?? []).map((p) => [p.uuid, p])),
    [productsQuery.data],
  );

  const pr = requestQuery.data;

  return (
    <div>
      <PageHeader
        title="Purchase Request"
        description="Requisition details and approval gateway before Purchase Order conversion (Ch.55, PRQ-001)."
        actions={
          <LoadingButton variant="ghost" size="sm" isLoading={false} onClick={() => router.push("/purchase-requests")}>
            Back to Requests
          </LoadingButton>
        }
      />

      {requestQuery.isLoading && (
        <Card>
          <CardContent className="pt-6">
            <Skeleton variant="text" className="w-1/3" />
          </CardContent>
        </Card>
      )}

      {requestQuery.isError && (
        <Alert
          variant="error"
          message={getPurchaseErrorMessage(requestQuery.error) ?? "Failed to load Purchase Request."}
        />
      )}

      {pr && (
        <div className="flex flex-col gap-6">
          <ErrorAlert message={getPurchaseErrorMessage(submitRequest.error ?? approveRequest.error)} />

          <Card>
            <CardHeader className="flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-500/15 text-primary-400">
                  <BookOpenIcon className="h-5 w-5" />
                </span>
                <CardTitle>{pr.requestNumber}</CardTitle>
                <StatusBadge status={pr.status} />
              </div>
              <div className="flex items-center gap-2">
                {pr.status === PurchaseRequestStatus.Draft && (
                  <LoadingButton
                    size="sm"
                    isLoading={submitRequest.isPending}
                    loadingLabel="Submitting…"
                    onClick={() => submitRequest.mutate()}
                  >
                    Submit for Approval
                  </LoadingButton>
                )}
                {pr.status === PurchaseRequestStatus.PendingApproval && (
                  <>
                    <LoadingButton
                      size="sm"
                      isLoading={approveRequest.isPending}
                      loadingLabel="Approving…"
                      onClick={() => approveRequest.mutate()}
                    >
                      Approve
                    </LoadingButton>
                    <LoadingButton
                      variant="ghost"
                      size="sm"
                      isLoading={false}
                      onClick={() => setIsRejectOpen(true)}
                    >
                      Reject
                    </LoadingButton>
                  </>
                )}
                {pr.status === PurchaseRequestStatus.Approved && (
                  <LoadingButton
                    size="sm"
                    isLoading={false}
                    onClick={() => setIsConvertOpen(true)}
                  >
                    Convert to Purchase Order
                  </LoadingButton>
                )}
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 pt-4">
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                <Field label="Request Date" value={pr.requestDate} />
                <Field label="Needed By" value={pr.neededByDate ?? "—"} />
                <Field label="Submitted At" value={pr.submittedAt?.slice(0, 10) ?? "—"} />
                <Field label="Decided At" value={pr.decidedAt?.slice(0, 10) ?? "—"} />
                <Field label="Requester" value={pr.requesterUserUuid} />
                <Field label="Approver" value={pr.approverUserUuid ?? "—"} />
              </dl>
              {pr.justification && <Field label="Justification" value={pr.justification} />}
              {pr.rejectionReason && <Field label="Rejection Reason" value={pr.rejectionReason} />}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Requested Lines</CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-surface-border light:border-light-surface-border text-xs uppercase tracking-wide text-ink-muted light:text-light-ink-muted">
                      <th className="py-2 pr-4">Product</th>
                      <th className="py-2 pr-4">Description</th>
                      <th className="py-2 pr-4">Quantity</th>
                      <th className="py-2">Est. Unit Price</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pr.lines.map((line) => {
                      const product = line.productUuid ? productByUuid.get(line.productUuid) : null;
                      return (
                        <tr
                          key={line.uuid}
                          className="border-b border-surface-border/60 light:border-light-surface-border/60 last:border-b-0"
                        >
                          <td className="py-3 pr-4">
                            {product ? `${product.productCode} — ${product.name}` : line.productUuid ?? "Service"}
                          </td>
                          <td className="py-3 pr-4">{line.description ?? "—"}</td>
                          <td className="py-3 pr-4">{line.quantity}</td>
                          <td className="py-3">{line.estimatedUnitPrice ?? "—"}</td>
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
        isOpen={isRejectOpen}
        onClose={() => setIsRejectOpen(false)}
        title="Reject Purchase Request"
        description="Provide an optional reason for rejecting this request."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            rejectRequest.mutate(rejectionReason.trim() || null, {
              onSuccess: () => setIsRejectOpen(false),
            });
          }}
        >
          <ErrorAlert message={getPurchaseErrorMessage(rejectRequest.error)} />
          <TextInput
            label="Rejection Reason"
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
          />
          <LoadingButton type="submit" isLoading={rejectRequest.isPending} loadingLabel="Rejecting…" className="w-full">
            Confirm Rejection
          </LoadingButton>
        </form>
      </Drawer>

      <Drawer
        isOpen={isConvertOpen}
        onClose={() => setIsConvertOpen(false)}
        title="Convert to Purchase Order"
        description="Creates a Draft PO from this Approved Purchase Request and marks the PR Converted (PO-001, PRQ-001)."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            convertToOrder.mutate(
              {
                purchaseRequestUuid,
                vendorUuid: poVendorUuid,
                warehouseUuid: poWarehouseUuid,
                orderNumber: poNumber.trim(),
                currencyUuid: poCurrencyUuid,
                orderDate: new Date().toISOString().slice(0, 10),
                expectedDeliveryDate: poExpectedDate,
              },
              {
                onSuccess: (created) => {
                  setIsConvertOpen(false);
                  router.push(`/purchase-orders/${created.uuid}`);
                },
              },
            );
          }}
        >
          <ErrorAlert message={getPurchaseErrorMessage(convertToOrder.error)} />
          <TextInput
            label="PO Number"
            placeholder="PO-2027-001"
            value={poNumber}
            onChange={(e) => setPoNumber(e.target.value)}
            required
          />
          <Select
            label="Qualified Vendor"
            placeholder="Select Active Vendor"
            options={activeVendorOptions}
            value={poVendorUuid}
            onChange={setPoVendorUuid}
          />
          <Select
            label="Destination Warehouse"
            placeholder="Select Warehouse"
            options={warehouseOptions}
            value={poWarehouseUuid}
            onChange={setPoWarehouseUuid}
          />
          <Select
            label="Currency"
            placeholder="Select Currency"
            options={currencyOptions}
            value={poCurrencyUuid}
            onChange={setPoCurrencyUuid}
          />
          <TextInput
            label="Expected Delivery Date"
            type="date"
            value={poExpectedDate}
            onChange={(e) => setPoExpectedDate(e.target.value)}
            required
          />
          <LoadingButton
            type="submit"
            isLoading={convertToOrder.isPending}
            disabled={!poNumber.trim() || !poVendorUuid || !poWarehouseUuid || !poCurrencyUuid}
            loadingLabel="Converting…"
            className="w-full"
          >
            Create Draft Purchase Order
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
