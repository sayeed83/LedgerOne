import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  CreateGoodsReceiptDto,
  GoodsReceiptResponseDto,
  InspectGoodsReceiptDto,
} from "@ledgerone/shared-types";
import * as purchaseService from "@/services/purchase.service";
import type { ApiError } from "@/services/api-client";
import { purchaseOrderQueryKey, purchaseOrdersByCompanyQueryKey } from "./use-purchase-orders";

export function goodsReceiptsByCompanyQueryKey(companyUuid?: string, purchaseOrderUuid?: string) {
  return ["purchase", "goods-receipts", "by-company", companyUuid ?? "none", purchaseOrderUuid ?? "all"] as const;
}

export function goodsReceiptQueryKey(goodsReceiptUuid: string) {
  return ["purchase", "goods-receipt", goodsReceiptUuid] as const;
}

export function useGoodsReceiptsByCompany(companyUuid: string | null, purchaseOrderUuid?: string) {
  return useQuery<GoodsReceiptResponseDto[], ApiError>({
    queryKey: goodsReceiptsByCompanyQueryKey(companyUuid ?? undefined, purchaseOrderUuid),
    queryFn: () => purchaseService.listGoodsReceiptsByCompany(companyUuid as string, purchaseOrderUuid),
    enabled: Boolean(companyUuid),
  });
}

export function useGoodsReceipt(goodsReceiptUuid: string | null) {
  return useQuery<GoodsReceiptResponseDto, ApiError>({
    queryKey: goodsReceiptQueryKey(goodsReceiptUuid ?? ""),
    queryFn: () => purchaseService.getGoodsReceipt(goodsReceiptUuid as string),
    enabled: Boolean(goodsReceiptUuid),
  });
}

export function useCreateGoodsReceipt(companyUuid: string, purchaseOrderUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<GoodsReceiptResponseDto, ApiError, CreateGoodsReceiptDto>({
    mutationFn: (payload) => purchaseService.createGoodsReceipt(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["purchase", "goods-receipts"] });
      queryClient.invalidateQueries({ queryKey: purchaseOrderQueryKey(purchaseOrderUuid) });
      queryClient.invalidateQueries({ queryKey: purchaseOrdersByCompanyQueryKey(companyUuid) });
    },
  });
}

export function useInspectGoodsReceipt(goodsReceiptUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<GoodsReceiptResponseDto, ApiError, InspectGoodsReceiptDto>({
    mutationFn: (payload) => purchaseService.inspectGoodsReceipt(goodsReceiptUuid, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: goodsReceiptQueryKey(goodsReceiptUuid) });
      queryClient.invalidateQueries({ queryKey: ["purchase", "goods-receipts"] });
    },
  });
}

export function useAcceptGoodsReceipt(companyUuid: string, goodsReceiptUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<GoodsReceiptResponseDto, ApiError, void>({
    mutationFn: () => purchaseService.acceptGoodsReceipt(goodsReceiptUuid),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: goodsReceiptQueryKey(goodsReceiptUuid) });
      queryClient.invalidateQueries({ queryKey: ["purchase", "goods-receipts"] });
      queryClient.invalidateQueries({ queryKey: ["purchase", "purchase-order"] });
      queryClient.invalidateQueries({ queryKey: purchaseOrdersByCompanyQueryKey(companyUuid) });
    },
  });
}
