"use client";

import { Controller, useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import type { CurrencyResponseDto, CustomerResponseDto, ProductResponseDto } from "@ledgerone/shared-types";
import { ErrorAlert, LoadingButton, PlusIcon, Select, TextInput, TrashIcon } from "@ledgerone/ui";
import * as accountingService from "@/services/accounting.service";
import * as inventoryService from "@/services/inventory.service";
import * as salesService from "@/services/sales.service";
import type { ApiError } from "@/services/api-client";
import { salesOrderFormSchema, type SalesOrderFormValues } from "../schemas/sales-order.schema";
import { useCompanyWarehouses } from "../hooks/use-sales-orders";

export interface SalesOrderFormProps {
  companyUuid: string;
  defaultValues?: SalesOrderFormValues;
  isEditing?: boolean;
  isSubmitting: boolean;
  serverError?: string | null;
  submitLabel?: string;
  onSubmit: (values: SalesOrderFormValues) => void;
}

export function SalesOrderForm({
  companyUuid,
  defaultValues,
  isEditing = false,
  isSubmitting,
  serverError,
  submitLabel = "Save Sales Order",
  onSubmit,
}: SalesOrderFormProps) {
  const today = new Date().toISOString().slice(0, 10);
  const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  const customersQuery = useQuery<CustomerResponseDto[], ApiError>({
    queryKey: ["sales", "customers", "by-company", companyUuid],
    queryFn: () => salesService.listCustomersByCompany(companyUuid),
    enabled: Boolean(companyUuid) && !isEditing,
  });
  const currenciesQuery = useQuery<CurrencyResponseDto[], ApiError>({
    queryKey: ["accounting", "currencies", "for-select"],
    queryFn: () => accountingService.listCurrencies("ACTIVE"),
  });
  const productsQuery = useQuery<ProductResponseDto[], ApiError>({
    queryKey: ["inventory", "products", "for-select", companyUuid],
    queryFn: () => inventoryService.listProductsByCompany(companyUuid),
    enabled: Boolean(companyUuid),
  });
  const warehousesQuery = useCompanyWarehouses(companyUuid);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<SalesOrderFormValues>({
    resolver: zodResolver(salesOrderFormSchema),
    defaultValues: defaultValues ?? {
      companyUuid,
      customerUuid: "",
      orderNumber: "",
      currencyUuid: "",
      orderDate: today,
      requestedDeliveryDate: nextWeek,
      notes: "",
      lines: [
        {
          productUuid: "",
          warehouseUuid: "",
          quantityOrdered: "1",
          unitPrice: "0",
          description: "",
        },
      ],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: "lines" });

  const customerOptions = (customersQuery.data ?? []).map((c) => ({ value: c.uuid, label: c.name }));
  const currencyOptions = (currenciesQuery.data ?? []).map((c) => ({
    value: c.uuid,
    label: `${c.isoCode} — ${c.name}`,
  }));
  const productOptions = (productsQuery.data ?? []).map((p) => ({
    value: p.uuid,
    label: `${p.productCode} — ${p.name}`,
  }));
  const warehouseOptions = (warehousesQuery.data ?? []).map((w) => ({
    value: w.uuid,
    label: `${w.warehouseCode} — ${w.name}`,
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
            label="Order Number"
            placeholder="e.g. SO-2027-001"
            error={errors.orderNumber?.message}
            {...register("orderNumber")}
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
        <TextInput label="Order Date" type="date" error={errors.orderDate?.message} {...register("orderDate")} />
        <TextInput
          label="Requested Delivery Date"
          type="date"
          error={errors.requestedDeliveryDate?.message}
          {...register("requestedDeliveryDate")}
        />
      </div>

      <TextInput label="Notes (optional)" placeholder="Delivery or order instructions" {...register("notes")} />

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
              append({ productUuid: "", warehouseUuid: "", quantityOrdered: "1", unitPrice: "0", description: "" })
            }
          >
            Add Line
          </LoadingButton>
        </div>

        {errors.lines?.message && <p className="text-xs text-danger-400">{errors.lines.message}</p>}

        {fields.map((item, index) => (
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
              <Controller
                name={`lines.${index}.warehouseUuid`}
                control={control}
                render={({ field }) => (
                  <Select
                    label="Warehouse"
                    placeholder="Select a Warehouse"
                    options={warehouseOptions}
                    value={field.value}
                    onChange={field.onChange}
                    error={errors.lines?.[index]?.warehouseUuid?.message}
                  />
                )}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <TextInput
                label="Quantity"
                placeholder="1"
                error={errors.lines?.[index]?.quantityOrdered?.message}
                {...register(`lines.${index}.quantityOrdered`)}
              />
              <TextInput
                label="Unit Price"
                placeholder="0.00"
                error={errors.lines?.[index]?.unitPrice?.message}
                {...register(`lines.${index}.unitPrice`)}
              />
              <TextInput label="Description (optional)" {...register(`lines.${index}.description`)} />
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
        ))}
      </div>

      <LoadingButton type="submit" isLoading={isSubmitting} loadingLabel="Saving…" className="w-full">
        {submitLabel}
      </LoadingButton>
    </form>
  );
}
