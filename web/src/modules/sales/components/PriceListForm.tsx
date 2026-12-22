"use client";

import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import type { AuthErrorFieldDetailDto, CurrencyResponseDto } from "@ledgerone/shared-types";
import { ErrorAlert, LoadingButton, Select, TextInput } from "@ledgerone/ui";
import * as accountingService from "@/services/accounting.service";
import type { ApiError } from "@/services/api-client";
import { priceListFormSchema, type PriceListFormValues } from "../schemas/price-list.schema";
import { CompanySelect } from "./CompanySelect";

export interface PriceListFormProps {
  companyUuid?: string;
  defaultValues?: PriceListFormValues;
  onSubmit: (values: PriceListFormValues) => void;
  isSubmitting: boolean;
  serverError?: string | null;
  fieldErrors?: AuthErrorFieldDetailDto[];
  submitLabel?: string;
  isEditing?: boolean;
  isCurrencyLocked?: boolean;
}

export function PriceListForm({
  companyUuid,
  defaultValues,
  onSubmit,
  isSubmitting,
  serverError,
  fieldErrors,
  submitLabel = "Save",
  isEditing = false,
  isCurrencyLocked = false,
}: PriceListFormProps) {
  const currenciesQuery = useQuery<CurrencyResponseDto[], ApiError>({
    queryKey: ["accounting", "currencies", "for-select"],
    queryFn: () => accountingService.listCurrencies("ACTIVE"),
  });

  const emptyValues: PriceListFormValues = {
    companyUuid: companyUuid ?? "",
    name: "",
    currencyUuid: "",
  };

  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors },
  } = useForm<PriceListFormValues>({
    resolver: zodResolver(priceListFormSchema),
    defaultValues: defaultValues ?? emptyValues,
  });

  useEffect(() => {
    fieldErrors?.forEach((detail) => {
      const field = detail.field as keyof PriceListFormValues;
      if (field in emptyValues) {
        setError(field, { type: "server", message: detail.message });
      }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fieldErrors, setError]);

  const currencyOptions = (currenciesQuery.data ?? []).map((currency) => ({
    value: currency.uuid,
    label: `${currency.isoCode} — ${currency.name}`,
  }));

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5" noValidate>
      <ErrorAlert message={serverError} />
      {isEditing || companyUuid ? (
        <input type="hidden" {...register("companyUuid")} />
      ) : (
        <Controller
          name="companyUuid"
          control={control}
          render={({ field }) => (
            <CompanySelect value={field.value} onChange={field.onChange} error={errors.companyUuid?.message} />
          )}
        />
      )}
      <TextInput label="Name" placeholder="e.g. Wholesale" error={errors.name?.message} {...register("name")} />
      <Controller
        name="currencyUuid"
        control={control}
        render={({ field }) => (
          <Select
            label="Currency"
            placeholder={currenciesQuery.isLoading ? "Loading currencies…" : "Select a Currency"}
            options={currencyOptions}
            value={field.value}
            onChange={field.onChange}
            disabled={isCurrencyLocked || currenciesQuery.isLoading}
            hint={isCurrencyLocked ? "Currency is locked once this Price List has lines (PRC-006)." : undefined}
            error={errors.currencyUuid?.message}
          />
        )}
      />
      <LoadingButton type="submit" isLoading={isSubmitting} loadingLabel="Saving…" className="w-full">
        {submitLabel}
      </LoadingButton>
    </form>
  );
}
