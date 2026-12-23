"use client";

import { Controller, useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import type {
  CurrencyResponseDto,
  CustomerResponseDto,
  PriceListResponseDto,
  ProductResponseDto,
} from "@ledgerone/shared-types";
import { ErrorAlert, LoadingButton, PlusIcon, Select, TextInput, TrashIcon } from "@ledgerone/ui";
import * as accountingService from "@/services/accounting.service";
import * as inventoryService from "@/services/inventory.service";
import * as salesService from "@/services/sales.service";
import type { ApiError } from "@/services/api-client";
import { quotationFormSchema, type QuotationFormValues } from "../schemas/quotation.schema";

export interface QuotationFormProps {
  companyUuid: string;
  defaultValues?: QuotationFormValues;
  isEditing?: boolean;
  isSubmitting: boolean;
  serverError?: string | null;
  submitLabel?: string;
  onSubmit: (values: QuotationFormValues) => void;
}

export function QuotationForm({
  companyUuid,
  defaultValues,
  isEditing = false,
  isSubmitting,
  serverError,
  submitLabel = "Save Quotation",
  onSubmit,
}: QuotationFormProps) {
  const today = new Date().toISOString().slice(0, 10);
  const nextMonth = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  const customersQuery = useQuery<CustomerResponseDto[], ApiError>({
    queryKey: ["sales", "customers", "by-company", companyUuid],
    queryFn: () => salesService.listCustomersByCompany(companyUuid),
    enabled: Boolean(companyUuid) && !isEditing,
  });
  const currenciesQuery = useQuery<CurrencyResponseDto[], ApiError>({
    queryKey: ["accounting", "currencies", "for-select"],
    queryFn: () => accountingService.listCurrencies("ACTIVE"),
  });
  const priceListsQuery = useQuery<PriceListResponseDto[], ApiError>({
    queryKey: ["sales", "price-lists", "by-company", companyUuid],
    queryFn: () => salesService.listPriceListsByCompany(companyUuid),
    enabled: Boolean(companyUuid),
  });
  const productsQuery = useQuery<ProductResponseDto[], ApiError>({
    queryKey: ["inventory", "products", "for-select", companyUuid],
    queryFn: () => inventoryService.listProductsByCompany(companyUuid),
    enabled: Boolean(companyUuid),
  });

  const {
    register,
    handleSubmit,
    control,
    watch,
    formState: { errors },
  } = useForm<QuotationFormValues>({
    resolver: zodResolver(quotationFormSchema),
    defaultValues: defaultValues ?? {
      companyUuid,
      customerUuid: "",
      quotationNumber: "",
      currencyUuid: "",
      quotationDate: today,
      validUntil: nextMonth,
      notes: "",
      lines: [
        {
          productUuid: "",
          quantity: "1",
          priceListUuid: "",
          isManualPrice: false,
          unitPrice: "",
          description: "",
        },
      ],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: "lines" });
  const watchedLines = watch("lines");

  const customerOptions = (customersQuery.data ?? []).map((c) => ({ value: c.uuid, label: c.name }));
  const currencyOptions = (currenciesQuery.data ?? []).map((c) => ({
    value: c.uuid,
    label: `${c.isoCode} — ${c.name}`,
  }));
  const priceListOptions = (priceListsQuery.data ?? []).map((p) => ({ value: p.uuid, label: p.name }));
  const productOptions = (productsQuery.data ?? []).map((p) => ({
    value: p.uuid,
    label: `${p.productCode} — ${p.name}`,
  }));

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5" noValidate>
      <ErrorAlert message={serverError} />
      <input type="hidden" {...register("companyUuid")} />

      {!isEditing && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Controller
            name="customerUuid"
            control={control}
            render={({ field }) => (
              <Select
                label="Customer"
                placeholder="Select a Customer"
                options={customerOptions}
                value={field.value}
                onChange={field.onChange}
                error={errors.customerUuid?.message}
              />
            )}
          />
          <TextInput
            label="Quotation Number"
            placeholder="e.g. QTN-2027-001"
            error={errors.quotationNumber?.message}
            {...register("quotationNumber")}
          />
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Controller
          name="currencyUuid"
          control={control}
          render={({ field }) => (
            <Select
              label="Currency"
              placeholder="Select a Currency"
              options={currencyOptions}
              value={field.value}
              onChange={field.onChange}
              error={errors.currencyUuid?.message}
            />
          )}
        />
        <TextInput
          label="Quotation Date"
          type="date"
          error={errors.quotationDate?.message}
          {...register("quotationDate")}
        />
        <TextInput
          label="Valid Until"
          type="date"
          error={errors.validUntil?.message}
          {...register("validUntil")}
        />
      </div>

      <TextInput label="Notes (optional)" placeholder="Terms or remarks" {...register("notes")} />

      <div className="flex flex-col gap-3 border-t border-surface-border light:border-light-surface-border pt-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-ink light:text-light-ink">Line Items</h3>
          <LoadingButton
            type="button"
            variant="secondary"
            size="sm"
            isLoading={false}
            leadingIcon={<PlusIcon className="h-4 w-4" />}
            onClick={() =>
              append({
                productUuid: "",
                quantity: "1",
                priceListUuid: "",
                isManualPrice: false,
                unitPrice: "",
                description: "",
              })
            }
          >
            Add Line
          </LoadingButton>
        </div>

        {errors.lines?.message && (
          <p className="text-xs text-danger-400">{errors.lines.message}</p>
        )}

        {fields.map((item, index) => {
          const isManual = watchedLines?.[index]?.isManualPrice === true;
          return (
            <div
              key={item.id}
              className="flex flex-col gap-3 rounded-xl border border-surface-border light:border-light-surface-border p-4"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Controller
                  name={`lines.${index}.productUuid`}
                  control={control}
                  render={({ field }) => (
                    <Select
                      label="Product"
                      placeholder="Select a Product"
                      options={productOptions}
                      value={field.value}
                      onChange={field.onChange}
                      error={errors.lines?.[index]?.productUuid?.message}
                    />
                  )}
                />
                <TextInput
                  label="Quantity"
                  placeholder="1"
                  error={errors.lines?.[index]?.quantity?.message}
                  {...register(`lines.${index}.quantity`)}
                />
              </div>

              <div className="flex items-center gap-2">
                <input
                  id={`manual-price-${index}`}
                  type="checkbox"
                  className="h-4 w-4 rounded border-surface-border"
                  {...register(`lines.${index}.isManualPrice`)}
                />
                <label htmlFor={`manual-price-${index}`} className="text-xs text-ink-muted light:text-light-ink-muted">
                  Manual/negotiated unit price (requires override permission)
                </label>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {isManual ? (
                  <TextInput
                    label="Unit Price"
                    placeholder="0.00"
                    error={errors.lines?.[index]?.unitPrice?.message}
                    {...register(`lines.${index}.unitPrice`)}
                  />
                ) : (
                  <Controller
                    name={`lines.${index}.priceListUuid`}
                    control={control}
                    render={({ field }) => (
                      <Select
                        label="Price List"
                        placeholder="Select a Price List"
                        options={priceListOptions}
                        value={field.value ?? ""}
                        onChange={field.onChange}
                        error={errors.lines?.[index]?.priceListUuid?.message}
                      />
                    )}
                  />
                )}
                <TextInput
                  label="Description (optional)"
                  placeholder="Optional note"
                  {...register(`lines.${index}.description`)}
                />
              </div>

              {fields.length > 1 && (
                <div className="flex justify-end">
                  <LoadingButton
                    type="button"
                    variant="ghost"
                    size="sm"
                    isLoading={false}
                    leadingIcon={<TrashIcon className="h-4 w-4" />}
                    onClick={() => remove(index)}
                  >
                    Remove Line
                  </LoadingButton>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <LoadingButton type="submit" isLoading={isSubmitting} loadingLabel="Saving…" className="w-full">
        {submitLabel}
      </LoadingButton>
    </form>
  );
}
