"use client";

import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import type { AuthErrorFieldDetailDto, ProductResponseDto } from "@ledgerone/shared-types";
import { ErrorAlert, LoadingButton, Select, TextInput } from "@ledgerone/ui";
import * as inventoryService from "@/services/inventory.service";
import type { ApiError } from "@/services/api-client";
import { priceListLineFormSchema, type PriceListLineFormValues } from "../schemas/price-list.schema";

export interface PriceListLineFormProps {
  companyUuid: string;
  defaultValues?: PriceListLineFormValues;
  onSubmit: (values: PriceListLineFormValues) => void;
  isSubmitting: boolean;
  serverError?: string | null;
  fieldErrors?: AuthErrorFieldDetailDto[];
  submitLabel?: string;
}

export function PriceListLineForm({
  companyUuid,
  defaultValues,
  onSubmit,
  isSubmitting,
  serverError,
  fieldErrors,
  submitLabel = "Save Line",
}: PriceListLineFormProps) {
  const productsQuery = useQuery<ProductResponseDto[], ApiError>({
    queryKey: ["inventory", "products", "for-select", companyUuid],
    queryFn: () => inventoryService.listProductsByCompany(companyUuid),
    enabled: Boolean(companyUuid),
  });

  const emptyValues: PriceListLineFormValues = {
    productUuid: "",
    price: "",
    minimumQuantity: "1",
    effectiveStartDate: "",
    effectiveEndDate: "",
  };

  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors },
  } = useForm<PriceListLineFormValues>({
    resolver: zodResolver(priceListLineFormSchema),
    defaultValues: defaultValues ?? emptyValues,
  });

  useEffect(() => {
    fieldErrors?.forEach((detail) => {
      const field = detail.field as keyof PriceListLineFormValues;
      if (field in emptyValues) {
        setError(field, { type: "server", message: detail.message });
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fieldErrors, setError]);

  const productOptions = (productsQuery.data ?? []).map((product) => ({
    value: product.uuid,
    label: `${product.productCode} — ${product.name}`,
  }));

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5" noValidate>
      <ErrorAlert message={serverError} />
      <Controller
        name="productUuid"
        control={control}
        render={({ field }) => (
          <Select
            label="Product"
            placeholder={productsQuery.isLoading ? "Loading products…" : "Select a Product"}
            options={productOptions}
            value={field.value}
            onChange={field.onChange}
            disabled={productsQuery.isLoading}
            hint="Must have a base Unit and belong to this Company (PRC-003/PRC-004)."
            error={errors.productUuid?.message}
          />
        )}
      />
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <TextInput label="Unit Price" placeholder="0.00" error={errors.price?.message} {...register("price")} />
        <TextInput
          label="Minimum Quantity"
          placeholder="1"
          hint="In the Product's base Unit."
          error={errors.minimumQuantity?.message}
          {...register("minimumQuantity")}
        />
      </div>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <TextInput
          label="Effective Start Date"
          type="date"
          error={errors.effectiveStartDate?.message}
          {...register("effectiveStartDate")}
        />
        <TextInput
          label="Effective End Date (optional)"
          type="date"
          hint="Leave blank for open-ended."
          error={errors.effectiveEndDate?.message}
          {...register("effectiveEndDate")}
        />
      </div>
      <LoadingButton type="submit" isLoading={isSubmitting} loadingLabel="Saving…" className="w-full">
        {submitLabel}
      </LoadingButton>
    </form>
  );
}
