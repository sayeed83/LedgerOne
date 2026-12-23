import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  CreatePurchaseInvoiceDto,
  PostPurchaseInvoiceDto,
  PurchaseInvoiceResponseDto,
} from "@ledgerone/shared-types";
import * as purchaseService from "@/services/purchase.service";
import type { ApiError } from "@/services/api-client";
import { purchaseOrderQueryKey, purchaseOrdersByCompanyQueryKey } from "./use-purchase-orders";

export function purchaseInvoicesByCompanyQueryKey(companyUuid?: string, purchaseOrderUuid?: string) {
  return ["purchase", "purchase-invoices", "by-company", companyUuid ?? "none", purchaseOrderUuid ?? "all"] as const;
}

export function purchaseInvoiceQueryKey(purchaseInvoiceUuid: string) {
  return ["purchase", "purchase-invoice", purchaseInvoiceUuid] as const;
}

export function usePurchaseInvoicesByCompany(companyUuid: string | null, purchaseOrderUuid?: string) {
  return useQuery<PurchaseInvoiceResponseDto[], ApiError>({
    queryKey: purchaseInvoicesByCompanyQueryKey(companyUuid ?? undefined, purchaseOrderUuid),
    queryFn: () => purchaseService.listPurchaseInvoicesByCompany(companyUuid as string, purchaseOrderUuid),
    enabled: Boolean(companyUuid),
  });
}

export function usePurchaseInvoice(purchaseInvoiceUuid: string | null) {
  return useQuery<PurchaseInvoiceResponseDto, ApiError>({
    queryKey: purchaseInvoiceQueryKey(purchaseInvoiceUuid ?? ""),
    queryFn: () => purchaseService.getPurchaseInvoice(purchaseInvoiceUuid as string),
    enabled: Boolean(purchaseInvoiceUuid),
  });
}

export function useCreatePurchaseInvoice(companyUuid: string, purchaseOrderUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<PurchaseInvoiceResponseDto, ApiError, CreatePurchaseInvoiceDto>({
    mutationFn: (payload) => purchaseService.createPurchaseInvoice(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: purchaseInvoicesByCompanyQueryKey(companyUuid) });
      queryClient.invalidateQueries({ queryKey: ["purchase", "purchase-invoices"] });
      queryClient.invalidateQueries({ queryKey: purchaseOrderQueryKey(purchaseOrderUuid) });
    },
  });
}

export function useMatchPurchaseInvoice(purchaseInvoiceUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<PurchaseInvoiceResponseDto, ApiError, void>({
    mutationFn: () => purchaseService.matchPurchaseInvoice(purchaseInvoiceUuid),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: purchaseInvoiceQueryKey(purchaseInvoiceUuid) });
      queryClient.invalidateQueries({ queryKey: ["purchase", "purchase-invoices"] });
    },
  });
}

export function usePostPurchaseInvoice(companyUuid: string, purchaseInvoiceUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<PurchaseInvoiceResponseDto, ApiError, PostPurchaseInvoiceDto>({
    mutationFn: (payload) => purchaseService.postPurchaseInvoice(purchaseInvoiceUuid, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: purchaseInvoiceQueryKey(purchaseInvoiceUuid) });
      queryClient.invalidateQueries({ queryKey: ["purchase", "purchase-invoices"] });
      queryClient.invalidateQueries({ queryKey: ["purchase", "purchase-order"] });
      queryClient.invalidateQueries({ queryKey: purchaseOrdersByCompanyQueryKey(companyUuid) });
    },
  });
}
