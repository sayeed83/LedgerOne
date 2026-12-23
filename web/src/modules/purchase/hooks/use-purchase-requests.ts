import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CreatePurchaseRequestDto, PurchaseRequestResponseDto } from "@ledgerone/shared-types";
import * as purchaseService from "@/services/purchase.service";
import type { ApiError } from "@/services/api-client";

export function purchaseRequestsByCompanyQueryKey(companyUuid?: string) {
  return ["purchase", "purchase-requests", "by-company", companyUuid ?? "none"] as const;
}

export function purchaseRequestQueryKey(purchaseRequestUuid: string) {
  return ["purchase", "purchase-request", purchaseRequestUuid] as const;
}

export function usePurchaseRequestsByCompany(companyUuid: string | null) {
  return useQuery<PurchaseRequestResponseDto[], ApiError>({
    queryKey: purchaseRequestsByCompanyQueryKey(companyUuid ?? undefined),
    queryFn: () => purchaseService.listPurchaseRequestsByCompany(companyUuid as string),
    enabled: Boolean(companyUuid),
  });
}

export function usePurchaseRequest(purchaseRequestUuid: string | null) {
  return useQuery<PurchaseRequestResponseDto, ApiError>({
    queryKey: purchaseRequestQueryKey(purchaseRequestUuid ?? ""),
    queryFn: () => purchaseService.getPurchaseRequest(purchaseRequestUuid as string),
    enabled: Boolean(purchaseRequestUuid),
  });
}

export function useCreatePurchaseRequest(companyUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<PurchaseRequestResponseDto, ApiError, CreatePurchaseRequestDto>({
    mutationFn: (payload) => purchaseService.createPurchaseRequest(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: purchaseRequestsByCompanyQueryKey(companyUuid) });
    },
  });
}

export function useSubmitPurchaseRequest(companyUuid: string, purchaseRequestUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<PurchaseRequestResponseDto, ApiError, void>({
    mutationFn: () => purchaseService.submitPurchaseRequest(purchaseRequestUuid),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: purchaseRequestQueryKey(purchaseRequestUuid) });
      queryClient.invalidateQueries({ queryKey: purchaseRequestsByCompanyQueryKey(companyUuid) });
    },
  });
}

export function useApprovePurchaseRequest(companyUuid: string, purchaseRequestUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<PurchaseRequestResponseDto, ApiError, void>({
    mutationFn: () => purchaseService.approvePurchaseRequest(purchaseRequestUuid),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: purchaseRequestQueryKey(purchaseRequestUuid) });
      queryClient.invalidateQueries({ queryKey: purchaseRequestsByCompanyQueryKey(companyUuid) });
    },
  });
}

export function useRejectPurchaseRequest(companyUuid: string, purchaseRequestUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<PurchaseRequestResponseDto, ApiError, string | null | undefined>({
    mutationFn: (reason) => purchaseService.rejectPurchaseRequest(purchaseRequestUuid, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: purchaseRequestQueryKey(purchaseRequestUuid) });
      queryClient.invalidateQueries({ queryKey: purchaseRequestsByCompanyQueryKey(companyUuid) });
    },
  });
}
