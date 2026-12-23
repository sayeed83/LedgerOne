import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CreateInvoiceRequestDto, InvoiceResponseDto, PostInvoiceRequestDto } from "@ledgerone/shared-types";
import * as salesService from "@/services/sales.service";
import type { ApiError } from "@/services/api-client";
import { salesOrderQueryKey, salesOrdersByCompanyQueryKey } from "./use-sales-orders";

export function invoicesByCompanyQueryKey(companyUuid?: string) {
  return ["sales", "invoices", "by-company", companyUuid ?? "none"] as const;
}

export function invoiceQueryKey(invoiceUuid: string) {
  return ["sales", "invoice", invoiceUuid] as const;
}

export function useInvoicesByCompany(companyUuid: string | null) {
  return useQuery<InvoiceResponseDto[], ApiError>({
    queryKey: invoicesByCompanyQueryKey(companyUuid ?? undefined),
    queryFn: () => salesService.listInvoicesByCompany(companyUuid as string),
    enabled: Boolean(companyUuid),
  });
}

export function useInvoice(invoiceUuid: string | null) {
  return useQuery<InvoiceResponseDto, ApiError>({
    queryKey: invoiceQueryKey(invoiceUuid ?? ""),
    queryFn: () => salesService.getInvoice(invoiceUuid as string),
    enabled: Boolean(invoiceUuid),
  });
}

export function useCreateInvoice(companyUuid: string, salesOrderUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<InvoiceResponseDto, ApiError, CreateInvoiceRequestDto>({
    mutationFn: (payload) => salesService.createInvoice(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: invoicesByCompanyQueryKey(companyUuid) });
      queryClient.invalidateQueries({ queryKey: salesOrderQueryKey(salesOrderUuid) });
    },
  });
}

export function usePostInvoice(companyUuid: string, invoiceUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<InvoiceResponseDto, ApiError, PostInvoiceRequestDto>({
    mutationFn: (payload) => salesService.postInvoice(invoiceUuid, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: invoiceQueryKey(invoiceUuid) });
      queryClient.invalidateQueries({ queryKey: invoicesByCompanyQueryKey(companyUuid) });
      queryClient.invalidateQueries({ queryKey: salesOrdersByCompanyQueryKey(companyUuid) });
    },
  });
}
