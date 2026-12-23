import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  CreatePurchaseOrderDto,
  CreatePurchaseOrderFromRequestDto,
  PurchaseOrderResponseDto,
} from "@ledgerone/shared-types";
import * as purchaseService from "@/services/purchase.service";
import type { ApiError } from "@/services/api-client";
import { purchaseRequestQueryKey, purchaseRequestsByCompanyQueryKey } from "./use-purchase-requests";

export function purchaseOrdersByCompanyQueryKey(companyUuid?: string) {
  return ["purchase", "purchase-orders", "by-company", companyUuid ?? "none"] as const;
}

export function purchaseOrderQueryKey(purchaseOrderUuid: string) {
  return ["purchase", "purchase-order", purchaseOrderUuid] as const;
}

export function usePurchaseOrdersByCompany(companyUuid: string | null) {
  return useQuery<PurchaseOrderResponseDto[], ApiError>({
    queryKey: purchaseOrdersByCompanyQueryKey(companyUuid ?? undefined),
    queryFn: () => purchaseService.listPurchaseOrdersByCompany(companyUuid as string),
    enabled: Boolean(companyUuid),
  });
}

export function usePurchaseOrder(purchaseOrderUuid: string | null) {
  return useQuery<PurchaseOrderResponseDto, ApiError>({
    queryKey: purchaseOrderQueryKey(purchaseOrderUuid ?? ""),
    queryFn: () => purchaseService.getPurchaseOrder(purchaseOrderUuid as string),
    enabled: Boolean(purchaseOrderUuid),
  });
}

export function useCreatePurchaseOrder(companyUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<PurchaseOrderResponseDto, ApiError, CreatePurchaseOrderDto>({
    mutationFn: (payload) => purchaseService.createPurchaseOrder(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: purchaseOrdersByCompanyQueryKey(companyUuid) });
    },
  });
}

export function useCreatePurchaseOrderFromRequest(companyUuid: string, purchaseRequestUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<PurchaseOrderResponseDto, ApiError, CreatePurchaseOrderFromRequestDto>({
    mutationFn: (payload) => purchaseService.createPurchaseOrderFromRequest(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: purchaseOrdersByCompanyQueryKey(companyUuid) });
      queryClient.invalidateQueries({ queryKey: purchaseRequestQueryKey(purchaseRequestUuid) });
      queryClient.invalidateQueries({ queryKey: purchaseRequestsByCompanyQueryKey(companyUuid) });
    },
  });
}

export function useConfirmPurchaseOrder(companyUuid: string, purchaseOrderUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<PurchaseOrderResponseDto, ApiError, void>({
    mutationFn: () => purchaseService.confirmPurchaseOrder(purchaseOrderUuid),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: purchaseOrderQueryKey(purchaseOrderUuid) });
      queryClient.invalidateQueries({ queryKey: purchaseOrdersByCompanyQueryKey(companyUuid) });
    },
  });
}

export function useCancelPurchaseOrder(companyUuid: string, purchaseOrderUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<PurchaseOrderResponseDto, ApiError, void>({
    mutationFn: () => purchaseService.cancelPurchaseOrder(purchaseOrderUuid),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: purchaseOrderQueryKey(purchaseOrderUuid) });
      queryClient.invalidateQueries({ queryKey: purchaseOrdersByCompanyQueryKey(companyUuid) });
    },
  });
}
