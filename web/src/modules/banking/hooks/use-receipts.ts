import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CreateReceiptDto, ReceiptResponseDto } from "@ledgerone/shared-types";
import * as bankingService from "@/services/banking.service";
import type { ApiError } from "@/services/api-client";

export function receiptsByCompanyQueryKey(companyUuid?: string) {
  return ["banking", "receipts", "by-company", companyUuid ?? "none"] as const;
}

export function receiptQueryKey(receiptUuid: string) {
  return ["banking", "receipt", receiptUuid] as const;
}

export function useReceiptsByCompany(companyUuid: string | null) {
  return useQuery<ReceiptResponseDto[], ApiError>({
    queryKey: receiptsByCompanyQueryKey(companyUuid ?? undefined),
    queryFn: () => bankingService.listReceiptsByCompany(companyUuid as string),
    enabled: Boolean(companyUuid),
  });
}

export function useReceipt(receiptUuid: string | null) {
  return useQuery<ReceiptResponseDto, ApiError>({
    queryKey: receiptQueryKey(receiptUuid ?? ""),
    queryFn: () => bankingService.getReceipt(receiptUuid as string),
    enabled: Boolean(receiptUuid),
  });
}

export function useCreateReceipt(companyUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<ReceiptResponseDto, ApiError, CreateReceiptDto>({
    mutationFn: (payload) => bankingService.createReceipt(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: receiptsByCompanyQueryKey(companyUuid) });
      queryClient.invalidateQueries({ queryKey: ["banking", "receipts"] });
    },
  });
}

export function usePostReceipt(companyUuid: string, receiptUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<ReceiptResponseDto, ApiError, void>({
    mutationFn: () => bankingService.postReceipt(receiptUuid),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: receiptQueryKey(receiptUuid) });
      queryClient.invalidateQueries({ queryKey: receiptsByCompanyQueryKey(companyUuid) });
      queryClient.invalidateQueries({ queryKey: ["banking", "receipts"] });
    },
  });
}
