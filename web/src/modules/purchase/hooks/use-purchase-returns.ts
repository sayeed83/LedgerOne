import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  CompletePurchaseReturnDto,
  CreatePurchaseReturnDto,
  PurchaseReturnResponseDto,
} from "@ledgerone/shared-types";
import * as purchaseService from "@/services/purchase.service";
import type { ApiError } from "@/services/api-client";
import { debitNotesByCompanyQueryKey } from "./use-debit-notes";
import { goodsReceiptQueryKey } from "./use-goods-receipts";

export function purchaseReturnsByCompanyQueryKey(companyUuid?: string, goodsReceiptUuid?: string) {
  return ["purchase", "purchase-returns", "by-company", companyUuid ?? "none", goodsReceiptUuid ?? "all"] as const;
}

export function purchaseReturnQueryKey(purchaseReturnUuid: string) {
  return ["purchase", "purchase-return", purchaseReturnUuid] as const;
}

export function usePurchaseReturnsByCompany(companyUuid: string | null, goodsReceiptUuid?: string) {
  return useQuery<PurchaseReturnResponseDto[], ApiError>({
    queryKey: purchaseReturnsByCompanyQueryKey(companyUuid ?? undefined, goodsReceiptUuid),
    queryFn: () => purchaseService.listPurchaseReturnsByCompany(companyUuid as string, goodsReceiptUuid),
    enabled: Boolean(companyUuid),
  });
}

export function usePurchaseReturn(purchaseReturnUuid: string | null) {
  return useQuery<PurchaseReturnResponseDto, ApiError>({
    queryKey: purchaseReturnQueryKey(purchaseReturnUuid ?? ""),
    queryFn: () => purchaseService.getPurchaseReturn(purchaseReturnUuid as string),
    enabled: Boolean(purchaseReturnUuid),
  });
}

export function useCreatePurchaseReturn(companyUuid: string, goodsReceiptUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<PurchaseReturnResponseDto, ApiError, CreatePurchaseReturnDto>({
    mutationFn: (payload) => purchaseService.createPurchaseReturn(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: purchaseReturnsByCompanyQueryKey(companyUuid) });
      queryClient.invalidateQueries({ queryKey: ["purchase", "purchase-returns"] });
      queryClient.invalidateQueries({ queryKey: goodsReceiptQueryKey(goodsReceiptUuid) });
    },
  });
}

export function useShipPurchaseReturn(companyUuid: string, purchaseReturnUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<PurchaseReturnResponseDto, ApiError, void>({
    mutationFn: () => purchaseService.shipPurchaseReturn(purchaseReturnUuid),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: purchaseReturnQueryKey(purchaseReturnUuid) });
      queryClient.invalidateQueries({ queryKey: purchaseReturnsByCompanyQueryKey(companyUuid) });
      queryClient.invalidateQueries({ queryKey: ["purchase", "purchase-returns"] });
    },
  });
}

export function useCompletePurchaseReturn(companyUuid: string, purchaseReturnUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<PurchaseReturnResponseDto, ApiError, CompletePurchaseReturnDto>({
    mutationFn: (payload) => purchaseService.completePurchaseReturn(purchaseReturnUuid, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: purchaseReturnQueryKey(purchaseReturnUuid) });
      queryClient.invalidateQueries({ queryKey: purchaseReturnsByCompanyQueryKey(companyUuid) });
      queryClient.invalidateQueries({ queryKey: ["purchase", "purchase-returns"] });
      queryClient.invalidateQueries({ queryKey: debitNotesByCompanyQueryKey(companyUuid) });
      queryClient.invalidateQueries({ queryKey: ["purchase", "debit-notes"] });
    },
  });
}
