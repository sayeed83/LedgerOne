"use client";

import { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type {
  CurrencyResponseDto,
  PriceListLineResponseDto,
  ProductResponseDto,
  ResolvePriceListPriceQueryDto,
} from "@ledgerone/shared-types";
import {
  Alert,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CoinsIcon,
  ConfirmDialog,
  Drawer,
  EmptyState,
  ErrorAlert,
  LoadingButton,
  PencilIcon,
  PlusIcon,
  Select,
  Skeleton,
  TextInput,
} from "@ledgerone/ui";
import * as accountingService from "@/services/accounting.service";
import * as inventoryService from "@/services/inventory.service";
import type { ApiError } from "@/services/api-client";
import { PageHeader } from "@/components/ui/PageHeader";
import { PriceListForm } from "../components/PriceListForm";
import { PriceListLineForm } from "../components/PriceListLineForm";
import { usePriceList, usePriceListLines, useResolvePriceListPrice } from "../hooks/use-price-lists";
import {
  useAddPriceListLine,
  useRemovePriceListLine,
  useReplacePriceListLinePrice,
  useSetPriceListLineEndDate,
  useUpdatePriceList,
  useUpdatePriceListLine,
} from "../hooks/use-price-list-mutations";
import {
  replacePriceListLinePriceFormSchema,
  resolvePriceFormSchema,
  setPriceListLineEndDateFormSchema,
  type ReplacePriceListLinePriceFormValues,
  type ResolvePriceFormValues,
  type SetPriceListLineEndDateFormValues,
} from "../schemas/price-list.schema";
import { getSalesErrorMessage } from "../utils/sales-error-messages";

export function PriceListDetailScreen() {
  const router = useRouter();
  const params = useParams<{ priceListUuid: string }>();
  const priceListUuid = params.priceListUuid;

  const priceListQuery = usePriceList(priceListUuid);
  const linesQuery = usePriceListLines(priceListUuid);
  const companyUuid = priceListQuery.data?.companyUuid ?? "";

  const currenciesQuery = useQuery<CurrencyResponseDto[], ApiError>({
    queryKey: ["accounting", "currencies", "for-select"],
    queryFn: () => accountingService.listCurrencies(),
  });
  const productsQuery = useQuery<ProductResponseDto[], ApiError>({
    queryKey: ["inventory", "products", "for-select", companyUuid],
    queryFn: () => inventoryService.listProductsByCompany(companyUuid),
    enabled: Boolean(companyUuid),
  });

  const updatePriceList = useUpdatePriceList(companyUuid, priceListUuid);
  const addLine = useAddPriceListLine(priceListUuid);
  const updateLine = useUpdatePriceListLine(priceListUuid);
  const removeLine = useRemovePriceListLine(priceListUuid);
  const setEndDate = useSetPriceListLineEndDate(priceListUuid);
  const replaceLinePrice = useReplacePriceListLinePrice(priceListUuid);

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isAddLineOpen, setIsAddLineOpen] = useState(false);
  const [editingLine, setEditingLine] = useState<PriceListLineResponseDto | null>(null);
  const [endDateLine, setEndDateLine] = useState<PriceListLineResponseDto | null>(null);
  const [replaceLine, setReplaceLine] = useState<PriceListLineResponseDto | null>(null);
  const [deleteLine, setDeleteLine] = useState<PriceListLineResponseDto | null>(null);

  const currencyLabel = useMemo(() => {
    const uuid = priceListQuery.data?.currencyUuid;
    if (!uuid) return "—";
    const match = (currenciesQuery.data ?? []).find((c) => c.uuid === uuid);
    return match ? `${match.isoCode} — ${match.name}` : uuid;
  }, [currenciesQuery.data, priceListQuery.data?.currencyUuid]);

  const productByUuid = useMemo(() => {
    const map = new Map<string, ProductResponseDto>();
    for (const product of productsQuery.data ?? []) {
      map.set(product.uuid, product);
    }
    return map;
  }, [productsQuery.data]);

  const lines = linesQuery.data ?? [];
  const hasLines = lines.length > 0;

  return (
    <div>
      <PageHeader
        title="Price List"
        description="Manage header details, effective-dated quantity tiers, and price resolution."
        actions={
          <LoadingButton variant="ghost" size="sm" isLoading={false} onClick={() => router.push("/price-lists")}>
            Back to Price Lists
          </LoadingButton>
        }
      />

      {priceListQuery.isLoading && (
        <Card>
          <CardContent className="flex flex-col gap-3 pt-6">
            <Skeleton variant="text" className="w-1/3" />
          </CardContent>
        </Card>
      )}

      {priceListQuery.isError && (
        <Alert
          variant="error"
          message={getSalesErrorMessage(priceListQuery.error) ?? "Failed to load Price List."}
        />
      )}

      {priceListQuery.data && (
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader className="flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-500/15 text-primary-400">
                  <CoinsIcon className="h-5 w-5" />
                </span>
                <CardTitle>{priceListQuery.data.name}</CardTitle>
              </div>
              <LoadingButton
                variant="secondary"
                size="sm"
                isLoading={false}
                leadingIcon={<PencilIcon className="h-4 w-4" />}
                onClick={() => setIsEditOpen(true)}
              >
                Edit
              </LoadingButton>
            </CardHeader>
            <CardContent className="pt-4">
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-ink-muted light:text-light-ink-muted">
                    Currency
                  </dt>
                  <dd className="mt-1 text-sm text-ink light:text-light-ink">{currencyLabel}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-ink-muted light:text-light-ink-muted">
                    Lines
                  </dt>
                  <dd className="mt-1 text-sm text-ink light:text-light-ink">{lines.length}</dd>
                </div>
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-center justify-between gap-4">
              <CardTitle>Price List Lines</CardTitle>
              <LoadingButton
                size="sm"
                isLoading={false}
                leadingIcon={<PlusIcon className="h-4 w-4" />}
                onClick={() => setIsAddLineOpen(true)}
              >
                Add Line
              </LoadingButton>
            </CardHeader>
            <CardContent className="pt-4">
              {linesQuery.isLoading && <Skeleton variant="text" className="w-1/2" />}
              {linesQuery.isError && (
                <Alert
                  variant="error"
                  message={getSalesErrorMessage(linesQuery.error) ?? "Failed to load Price List Lines."}
                />
              )}
              {!linesQuery.isLoading && !linesQuery.isError && lines.length === 0 && (
                <EmptyState
                  icon={<CoinsIcon className="h-6 w-6" />}
                  title="No lines yet"
                  description="Add a Product, unit price, minimum quantity, and effective start date."
                  action={
                    <LoadingButton isLoading={false} onClick={() => setIsAddLineOpen(true)}>
                      Add Line
                    </LoadingButton>
                  }
                />
              )}
              {lines.length > 0 && (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-surface-border light:border-light-surface-border text-xs uppercase tracking-wide text-ink-muted light:text-light-ink-muted">
                        <th className="py-2 pr-4">Product</th>
                        <th className="py-2 pr-4">Price</th>
                        <th className="py-2 pr-4">Min Qty</th>
                        <th className="py-2 pr-4">Effective From</th>
                        <th className="py-2 pr-4">Effective To</th>
                        <th className="py-2 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {lines.map((line) => {
                        const product = productByUuid.get(line.productUuid);
                        return (
                          <tr
                            key={line.uuid}
                            className="border-b border-surface-border/60 light:border-light-surface-border/60 last:border-b-0"
                          >
                            <td className="py-3 pr-4">
                              {product ? `${product.productCode} — ${product.name}` : line.productUuid}
                            </td>
                            <td className="py-3 pr-4 font-medium">{line.price}</td>
                            <td className="py-3 pr-4">{line.minimumQuantity}</td>
                            <td className="py-3 pr-4">{line.effectiveStartDate}</td>
                            <td className="py-3 pr-4">{line.effectiveEndDate ?? "Open-ended"}</td>
                            <td className="py-3 text-right">
                              <div className="flex flex-wrap justify-end gap-2">
                                <LoadingButton
                                  variant="ghost"
                                  size="sm"
                                  isLoading={false}
                                  onClick={() => setEditingLine(line)}
                                >
                                  Edit
                                </LoadingButton>
                                <LoadingButton
                                  variant="ghost"
                                  size="sm"
                                  isLoading={false}
                                  onClick={() => setEndDateLine(line)}
                                >
                                  End Date
                                </LoadingButton>
                                <LoadingButton
                                  variant="secondary"
                                  size="sm"
                                  isLoading={false}
                                  onClick={() => setReplaceLine(line)}
                                >
                                  Replace
                                </LoadingButton>
                                <LoadingButton
                                  variant="danger"
                                  size="sm"
                                  isLoading={false}
                                  onClick={() => setDeleteLine(line)}
                                >
                                  Delete
                                </LoadingButton>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          <ResolvePriceCard
            priceListUuid={priceListUuid}
            products={productsQuery.data ?? []}
            productByUuid={productByUuid}
          />
        </div>
      )}

      <Drawer
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        title="Edit Price List"
        description="Update this Price List's name or Currency."
      >
        {priceListQuery.data && (
          <PriceListForm
            isEditing
            isCurrencyLocked={hasLines}
            companyUuid={priceListQuery.data.companyUuid}
            defaultValues={{
              companyUuid: priceListQuery.data.companyUuid,
              name: priceListQuery.data.name,
              currencyUuid: priceListQuery.data.currencyUuid,
            }}
            isSubmitting={updatePriceList.isPending}
            serverError={getSalesErrorMessage(updatePriceList.error)}
            fieldErrors={updatePriceList.error?.details}
            onSubmit={(values) =>
              updatePriceList.mutate(
                { name: values.name, ...(hasLines ? {} : { currencyUuid: values.currencyUuid }) },
                { onSuccess: () => setIsEditOpen(false) },
              )
            }
          />
        )}
      </Drawer>

      <Drawer
        isOpen={isAddLineOpen}
        onClose={() => setIsAddLineOpen(false)}
        title="Add Price List Line"
        description="Define a Product's unit price from a minimum quantity and start date."
      >
        <PriceListLineForm
          companyUuid={companyUuid}
          submitLabel="Add Line"
          isSubmitting={addLine.isPending}
          serverError={getSalesErrorMessage(addLine.error)}
          fieldErrors={addLine.error?.details}
          onSubmit={(values) =>
            addLine.mutate(
              {
                productUuid: values.productUuid,
                price: values.price,
                minimumQuantity: values.minimumQuantity,
                effectiveStartDate: values.effectiveStartDate,
                effectiveEndDate: values.effectiveEndDate ? values.effectiveEndDate : null,
              },
              { onSuccess: () => setIsAddLineOpen(false) },
            )
          }
        />
      </Drawer>

      <Drawer
        isOpen={Boolean(editingLine)}
        onClose={() => setEditingLine(null)}
        title="Edit Price List Line"
        description="Only future-dated lines may be edited in place (PRC-007)."
      >
        {editingLine && (
          <PriceListLineForm
            companyUuid={companyUuid}
            defaultValues={{
              productUuid: editingLine.productUuid,
              price: editingLine.price,
              minimumQuantity: editingLine.minimumQuantity,
              effectiveStartDate: editingLine.effectiveStartDate,
              effectiveEndDate: editingLine.effectiveEndDate ?? "",
            }}
            submitLabel="Save Changes"
            isSubmitting={updateLine.isPending}
            serverError={getSalesErrorMessage(updateLine.error)}
            fieldErrors={updateLine.error?.details}
            onSubmit={(values) =>
              updateLine.mutate(
                {
                  lineUuid: editingLine.uuid,
                  payload: {
                    productUuid: values.productUuid,
                    price: values.price,
                    minimumQuantity: values.minimumQuantity,
                    effectiveStartDate: values.effectiveStartDate,
                    effectiveEndDate: values.effectiveEndDate ? values.effectiveEndDate : null,
                  },
                },
                { onSuccess: () => setEditingLine(null) },
              )
            }
          />
        )}
      </Drawer>

      <Drawer
        isOpen={Boolean(endDateLine)}
        onClose={() => setEndDateLine(null)}
        title="Set Line End Date"
        description="Leave blank to make this line open-ended (PRC-007)."
      >
        {endDateLine && (
          <SetEndDateForm
            defaultEndDate={endDateLine.effectiveEndDate ?? ""}
            isSubmitting={setEndDate.isPending}
            serverError={getSalesErrorMessage(setEndDate.error)}
            onSubmit={(values) =>
              setEndDate.mutate(
                {
                  lineUuid: endDateLine.uuid,
                  payload: { effectiveEndDate: values.effectiveEndDate ? values.effectiveEndDate : null },
                },
                { onSuccess: () => setEndDateLine(null) },
              )
            }
          />
        )}
      </Drawer>

      <Drawer
        isOpen={Boolean(replaceLine)}
        onClose={() => setReplaceLine(null)}
        title="Replace Effective Line Price"
        description="Atomically ends the current effective line the day before and adds a replacement line (ADR-007)."
      >
        {replaceLine && (
          <ReplaceLinePriceForm
            isSubmitting={replaceLinePrice.isPending}
            serverError={getSalesErrorMessage(replaceLinePrice.error)}
            onSubmit={(values) =>
              replaceLinePrice.mutate(
                {
                  lineUuid: replaceLine.uuid,
                  payload: {
                    price: values.price,
                    effectiveStartDate: values.effectiveStartDate,
                    effectiveEndDate: values.effectiveEndDate ? values.effectiveEndDate : null,
                  },
                },
                { onSuccess: () => setReplaceLine(null) },
              )
            }
          />
        )}
      </Drawer>

      <ConfirmDialog
        isOpen={Boolean(deleteLine)}
        onClose={() => setDeleteLine(null)}
        onConfirm={() => {
          if (!deleteLine) return;
          removeLine.mutate(deleteLine.uuid, { onSuccess: () => setDeleteLine(null) });
        }}
        title="Delete this Price List Line?"
        description="Only future-dated lines can be deleted (PRC-007). Effective or ended lines will be rejected."
        confirmLabel="Delete"
        isDestructive
        isConfirming={removeLine.isPending}
      />
    </div>
  );
}

function SetEndDateForm({
  defaultEndDate,
  onSubmit,
  isSubmitting,
  serverError,
}: {
  defaultEndDate: string;
  onSubmit: (values: SetPriceListLineEndDateFormValues) => void;
  isSubmitting: boolean;
  serverError?: string | null;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SetPriceListLineEndDateFormValues>({
    resolver: zodResolver(setPriceListLineEndDateFormSchema),
    defaultValues: { effectiveEndDate: defaultEndDate },
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5" noValidate>
      <ErrorAlert message={serverError} />
      <TextInput
        label="Effective End Date (optional)"
        type="date"
        hint="Leave blank for open-ended."
        error={errors.effectiveEndDate?.message}
        {...register("effectiveEndDate")}
      />
      <LoadingButton type="submit" isLoading={isSubmitting} loadingLabel="Saving…" className="w-full">
        Update End Date
      </LoadingButton>
    </form>
  );
}

function ReplaceLinePriceForm({
  onSubmit,
  isSubmitting,
  serverError,
}: {
  onSubmit: (values: ReplacePriceListLinePriceFormValues) => void;
  isSubmitting: boolean;
  serverError?: string | null;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ReplacePriceListLinePriceFormValues>({
    resolver: zodResolver(replacePriceListLinePriceFormSchema),
    defaultValues: { price: "", effectiveStartDate: "", effectiveEndDate: "" },
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5" noValidate>
      <ErrorAlert message={serverError} />
      <TextInput label="New Unit Price" placeholder="0.00" error={errors.price?.message} {...register("price")} />
      <TextInput
        label="Replacement Start Date"
        type="date"
        hint="Existing line ends the day before this date."
        error={errors.effectiveStartDate?.message}
        {...register("effectiveStartDate")}
      />
      <TextInput
        label="Replacement End Date (optional)"
        type="date"
        hint="Leave blank for open-ended."
        error={errors.effectiveEndDate?.message}
        {...register("effectiveEndDate")}
      />
      <LoadingButton type="submit" isLoading={isSubmitting} loadingLabel="Replacing…" className="w-full">
        Replace Price
      </LoadingButton>
    </form>
  );
}

function ResolvePriceCard({
  priceListUuid,
  products,
  productByUuid,
}: {
  priceListUuid: string;
  products: ProductResponseDto[];
  productByUuid: Map<string, ProductResponseDto>;
}) {
  const [query, setQuery] = useState<ResolvePriceListPriceQueryDto | null>(null);
  const resolveQuery = useResolvePriceListPrice(priceListUuid, query);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<ResolvePriceFormValues>({
    resolver: zodResolver(resolvePriceFormSchema),
    defaultValues: { productUuid: "", quantity: "1", transactionDate: new Date().toISOString().slice(0, 10) },
  });

  const productOptions = products.map((product) => ({
    value: product.uuid,
    label: `${product.productCode} — ${product.name}`,
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle>Resolve Price</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 pt-4">
        <form
          onSubmit={handleSubmit((values) => setQuery(values))}
          className="grid grid-cols-1 gap-4 sm:grid-cols-4 sm:items-end"
          noValidate
        >
          <Controller
            name="productUuid"
            control={control}
            render={({ field }) => (
              <Select
                label="Product"
                placeholder="Select a Product"
                options={productOptions}
                value={field.value}
                onChange={field.onChange}
                error={errors.productUuid?.message}
              />
            )}
          />
          <TextInput label="Quantity" error={errors.quantity?.message} {...register("quantity")} />
          <TextInput
            label="Transaction Date"
            type="date"
            error={errors.transactionDate?.message}
            {...register("transactionDate")}
          />
          <LoadingButton type="submit" isLoading={resolveQuery.isFetching}>
            Resolve
          </LoadingButton>
        </form>

        {resolveQuery.isError && (
          <Alert variant="error" message={getSalesErrorMessage(resolveQuery.error) ?? "Failed to resolve price."} />
        )}

        {query && !resolveQuery.isFetching && !resolveQuery.isError && (
          <div className="rounded-xl border border-surface-border light:border-light-surface-border p-4 text-sm">
            {resolveQuery.data ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                <div>
                  <span className="block text-xs uppercase text-ink-muted light:text-light-ink-muted">Product</span>
                  <span className="font-medium">
                    {productByUuid.get(resolveQuery.data.productUuid)?.name ?? resolveQuery.data.productUuid}
                  </span>
                </div>
                <div>
                  <span className="block text-xs uppercase text-ink-muted light:text-light-ink-muted">Unit Price</span>
                  <span className="font-semibold">{resolveQuery.data.price}</span>
                </div>
                <div>
                  <span className="block text-xs uppercase text-ink-muted light:text-light-ink-muted">Min Quantity</span>
                  <span>{resolveQuery.data.minimumQuantity}</span>
                </div>
                <div>
                  <span className="block text-xs uppercase text-ink-muted light:text-light-ink-muted">Effective</span>
                  <span>
                    {resolveQuery.data.effectiveStartDate} – {resolveQuery.data.effectiveEndDate ?? "Open-ended"}
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-ink-muted light:text-light-ink-muted">
                No applicable Price List Line found for that Product, quantity, and date.
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
