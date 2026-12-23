"use client";

import { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  QuotationStatus,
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
  PencilIcon,
  Select,
  Skeleton,
  TextInput,
} from "@ledgerone/ui";
import * as accountingService from "@/services/accounting.service";
import * as inventoryService from "@/services/inventory.service";
import type { ApiError } from "@/services/api-client";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { QuotationForm } from "../components/QuotationForm";
import { useQuotation, useQuotationAction, useUpdateQuotation } from "../hooks/use-quotations";
import { useCompanyWarehouses, useConvertQuotationToSalesOrder } from "../hooks/use-sales-orders";
import { convertQuotationFormSchema, type ConvertQuotationFormValues } from "../schemas/sales-order.schema";
import { getSalesErrorMessage } from "../utils/sales-error-messages";

// Placeholder UUID passed only to satisfy `quotationFormSchema` during edit mode
// where `customerUuid` is hidden and never sent in the PUT payload.
const UNCHANGED_CUSTOMER_PLACEHOLDER = "00000000-0000-0000-0000-000000000000";

export function QuotationDetailScreen() {
  const router = useRouter();
  const params = useParams<{ quotationUuid: string }>();
  const quotationUuid = params.quotationUuid;

  const quotationQuery = useQuotation(quotationUuid);
  const companyUuid = quotationQuery.data?.companyUuid ?? "";

  const currenciesQuery = useQuery<CurrencyResponseDto[], ApiError>({
    queryKey: ["accounting", "currencies", "for-select"],
    queryFn: () => accountingService.listCurrencies(),
  });
  const productsQuery = useQuery<ProductResponseDto[], ApiError>({
    queryKey: ["inventory", "products", "for-select", companyUuid],
    queryFn: () => inventoryService.listProductsByCompany(companyUuid),
    enabled: Boolean(companyUuid),
  });

  const updateQuotation = useUpdateQuotation(companyUuid, quotationUuid);
  const sendAction = useQuotationAction(companyUuid, quotationUuid, "send");
  const acceptAction = useQuotationAction(companyUuid, quotationUuid, "accept");
  const rejectAction = useQuotationAction(companyUuid, quotationUuid, "reject");
  const expireAction = useQuotationAction(companyUuid, quotationUuid, "expire");
  const convertAction = useConvertQuotationToSalesOrder(companyUuid, quotationUuid);
  const warehousesQuery = useCompanyWarehouses(companyUuid || null);

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isConvertOpen, setIsConvertOpen] = useState(false);

  const currencyLabel = useMemo(() => {
    const uuid = quotationQuery.data?.currencyUuid;
    if (!uuid) return "—";
    const match = (currenciesQuery.data ?? []).find((c) => c.uuid === uuid);
    return match ? `${match.isoCode} — ${match.name}` : uuid;
  }, [currenciesQuery.data, quotationQuery.data?.currencyUuid]);

  const productByUuid = useMemo(() => {
    const map = new Map<string, ProductResponseDto>();
    for (const product of productsQuery.data ?? []) {
      map.set(product.uuid, product);
    }
    return map;
  }, [productsQuery.data]);

  const actionError = sendAction.error ?? acceptAction.error ?? rejectAction.error ?? expireAction.error;
  const quotation = quotationQuery.data;

  return (
    <div>
      <PageHeader
        title="Quotation"
        description="Quotation details, line items, and lifecycle actions."
        actions={
          <LoadingButton variant="ghost" size="sm" isLoading={false} onClick={() => router.push("/quotations")}>
            Back to Quotations
          </LoadingButton>
        }
      />

      {quotationQuery.isLoading && (
        <Card>
          <CardContent className="flex flex-col gap-3 pt-6">
            <Skeleton variant="text" className="w-1/3" />
          </CardContent>
        </Card>
      )}

      {quotationQuery.isError && (
        <Alert
          variant="error"
          message={getSalesErrorMessage(quotationQuery.error) ?? "Failed to load Quotation."}
        />
      )}

      {quotation && (
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader className="flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-500/15 text-primary-400">
                  <ListIcon className="h-5 w-5" />
                </span>
                <CardTitle>{quotation.quotationNumber}</CardTitle>
                <StatusBadge status={quotation.status} />
              </div>
              {quotation.status === QuotationStatus.Draft && (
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
              {actionError && (
                <Alert variant="error" message={getSalesErrorMessage(actionError) ?? "Action failed."} />
              )}
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                <Field label="Currency" value={currencyLabel} />
                <Field label="Revision" value={String(quotation.revisionNumber)} />
                <Field label="Quotation Date" value={quotation.quotationDate} />
                <Field label="Valid Until" value={quotation.validUntil} />
              </dl>
              {quotation.notes && <Field label="Notes" value={quotation.notes} />}

              <div className="flex flex-wrap gap-2 border-t border-surface-border light:border-light-surface-border pt-4">
                {quotation.status === QuotationStatus.Draft && (
                  <LoadingButton
                    size="sm"
                    isLoading={sendAction.isPending}
                    onClick={() => sendAction.mutate()}
                  >
                    Send to Customer
                  </LoadingButton>
                )}
                {quotation.status === QuotationStatus.Sent && (
                  <>
                    <LoadingButton
                      size="sm"
                      isLoading={acceptAction.isPending}
                      onClick={() => acceptAction.mutate()}
                    >
                      Mark Accepted
                    </LoadingButton>
                    <LoadingButton
                      variant="danger"
                      size="sm"
                      isLoading={rejectAction.isPending}
                      onClick={() => rejectAction.mutate()}
                    >
                      Mark Rejected
                    </LoadingButton>
                    <LoadingButton
                      variant="secondary"
                      size="sm"
                      isLoading={expireAction.isPending}
                      onClick={() => expireAction.mutate()}
                    >
                      Mark Expired
                    </LoadingButton>
                  </>
                )}
                {quotation.status === QuotationStatus.Accepted && (
                  <LoadingButton size="sm" isLoading={false} onClick={() => setIsConvertOpen(true)}>
                    Convert to Sales Order
                  </LoadingButton>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Line Items</CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-surface-border light:border-light-surface-border text-xs uppercase tracking-wide text-ink-muted light:text-light-ink-muted">
                      <th className="py-2 pr-4">Product</th>
                      <th className="py-2 pr-4">Qty</th>
                      <th className="py-2 pr-4">Unit Price</th>
                      <th className="py-2 pr-4">Pricing Source</th>
                      <th className="py-2">Description</th>
                    </tr>
                  </thead>
                  <tbody>
                    {quotation.lines.map((line) => {
                      const product = productByUuid.get(line.productUuid);
                      return (
                        <tr
                          key={line.uuid}
                          className="border-b border-surface-border/60 light:border-light-surface-border/60 last:border-b-0"
                        >
                          <td className="py-3 pr-4">
                            {product ? `${product.productCode} — ${product.name}` : line.productUuid}
                          </td>
                          <td className="py-3 pr-4">{line.quantity}</td>
                          <td className="py-3 pr-4 font-medium">{line.unitPrice}</td>
                          <td className="py-3 pr-4">{line.isManualPrice ? "Manual" : "Price List"}</td>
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
        title="Edit Draft Quotation"
        description="Only Draft Quotations may be edited."
      >
        {quotation && (
          <QuotationForm
            isEditing
            companyUuid={quotation.companyUuid}
            defaultValues={{
              companyUuid: quotation.companyUuid,
              customerUuid: UNCHANGED_CUSTOMER_PLACEHOLDER,
              quotationNumber: quotation.quotationNumber,
              currencyUuid: quotation.currencyUuid,
              quotationDate: quotation.quotationDate,
              validUntil: quotation.validUntil,
              notes: quotation.notes ?? "",
              lines: quotation.lines.map((line) => ({
                productUuid: line.productUuid,
                quantity: line.quantity,
                priceListUuid: line.priceListUuid ?? "",
                isManualPrice: line.isManualPrice,
                unitPrice: line.unitPrice,
                description: line.description ?? "",
              })),
            }}
            submitLabel="Save Changes"
            isSubmitting={updateQuotation.isPending}
            serverError={getSalesErrorMessage(updateQuotation.error)}
            onSubmit={(values) =>
              updateQuotation.mutate(
                {
                  currencyUuid: values.currencyUuid,
                  quotationDate: values.quotationDate,
                  validUntil: values.validUntil,
                  notes: values.notes || null,
                  lines: values.lines.map((line) => ({
                    productUuid: line.productUuid,
                    quantity: line.quantity,
                    isManualPrice: line.isManualPrice,
                    ...(line.isManualPrice
                      ? { unitPrice: line.unitPrice }
                      : { priceListUuid: line.priceListUuid || null }),
                    description: line.description || null,
                  })),
                },
                { onSuccess: () => setIsEditOpen(false) },
              )
            }
          />
        )}
      </Drawer>
      <Drawer
        isOpen={isConvertOpen}
        onClose={() => setIsConvertOpen(false)}
        title="Convert to Sales Order"
        description="Carries forward all line items, pricing, and notes into a Draft Sales Order (QUO-002)."
      >
        {quotation && (
          <ConvertQuotationForm
            defaultNumber={`SO-${quotation.quotationNumber}`}
            warehouseOptions={(warehousesQuery.data ?? []).map((w) => ({
              value: w.uuid,
              label: `${w.warehouseCode} — ${w.name}`,
            }))}
            isSubmitting={convertAction.isPending}
            serverError={getSalesErrorMessage(convertAction.error)}
            onSubmit={(values) =>
              convertAction.mutate(
                {
                  quotationUuid: quotation.uuid,
                  orderNumber: values.orderNumber,
                  orderDate: values.orderDate,
                  requestedDeliveryDate: values.requestedDeliveryDate,
                  warehouseUuid: values.warehouseUuid,
                  notes: values.notes || null,
                },
                {
                  onSuccess: (order) => {
                    setIsConvertOpen(false);
                    router.push(`/sales-orders/${order.uuid}`);
                  },
                },
              )
            }
          />
        )}
      </Drawer>
    </div>
  );
}

function ConvertQuotationForm({
  defaultNumber,
  warehouseOptions,
  isSubmitting,
  serverError,
  onSubmit,
}: {
  defaultNumber: string;
  warehouseOptions: { value: string; label: string }[];
  isSubmitting: boolean;
  serverError?: string | null;
  onSubmit: (values: ConvertQuotationFormValues) => void;
}) {
  const today = new Date().toISOString().slice(0, 10);
  const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<ConvertQuotationFormValues>({
    resolver: zodResolver(convertQuotationFormSchema),
    defaultValues: { orderNumber: defaultNumber.slice(0, 50), orderDate: today, requestedDeliveryDate: nextWeek, warehouseUuid: "", notes: "" },
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
      <ErrorAlert message={serverError} />
      <TextInput label="Order Number" error={errors.orderNumber?.message} {...register("orderNumber")} />
      <Controller
        name="warehouseUuid"
        control={control}
        render={({ field }) => (
          <Select
            label="Fulfillment Warehouse"
            placeholder="Select a Warehouse"
            options={warehouseOptions}
            value={field.value}
            onChange={field.onChange}
            error={errors.warehouseUuid?.message}
          />
        )}
      />
      <TextInput label="Order Date" type="date" error={errors.orderDate?.message} {...register("orderDate")} />
      <TextInput label="Requested Delivery Date" type="date" error={errors.requestedDeliveryDate?.message} {...register("requestedDeliveryDate")} />
      <TextInput label="Notes (optional)" {...register("notes")} />
      <LoadingButton type="submit" isLoading={isSubmitting} loadingLabel="Converting…" className="w-full">
        Convert to Sales Order
      </LoadingButton>
    </form>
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
