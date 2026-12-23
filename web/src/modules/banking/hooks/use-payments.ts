import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { CreatePaymentDto, PaymentResponseDto } from "@ledgerone/shared-types";
import * as bankingService from "@/services/banking.service";
import type { ApiError } from "@/services/api-client";

export function paymentsByCompanyQueryKey(companyUuid?: string) {
  return ["banking", "payments", "by-company", companyUuid ?? "none"] as const;
}

export function paymentQueryKey(paymentUuid: string) {
  return ["banking", "payment", paymentUuid] as const;
}

export function usePaymentsByCompany(companyUuid: string | null) {
  return useQuery<PaymentResponseDto[], ApiError>({
    queryKey: paymentsByCompanyQueryKey(companyUuid ?? undefined),
    queryFn: () => bankingService.listPaymentsByCompany(companyUuid as string),
    enabled: Boolean(companyUuid),
  });
}

export function usePayment(paymentUuid: string | null) {
  return useQuery<PaymentResponseDto, ApiError>({
    queryKey: paymentQueryKey(paymentUuid ?? ""),
    queryFn: () => bankingService.getPayment(paymentUuid as string),
    enabled: Boolean(paymentUuid),
  });
}

export function useCreatePayment(companyUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<PaymentResponseDto, ApiError, CreatePaymentDto>({
    mutationFn: (payload) => bankingService.createPayment(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: paymentsByCompanyQueryKey(companyUuid) });
      queryClient.invalidateQueries({ queryKey: ["banking", "payments"] });
    },
  });
}

export function useSubmitPayment(companyUuid: string, paymentUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<PaymentResponseDto, ApiError, void>({
    mutationFn: () => bankingService.submitPayment(paymentUuid),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: paymentQueryKey(paymentUuid) });
      queryClient.invalidateQueries({ queryKey: paymentsByCompanyQueryKey(companyUuid) });
    },
  });
}

export function useApprovePayment(companyUuid: string, paymentUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<PaymentResponseDto, ApiError, void>({
    mutationFn: () => bankingService.approvePayment(paymentUuid),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: paymentQueryKey(paymentUuid) });
      queryClient.invalidateQueries({ queryKey: paymentsByCompanyQueryKey(companyUuid) });
    },
  });
}

export function useRejectPayment(companyUuid: string, paymentUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<PaymentResponseDto, ApiError, string | undefined>({
    mutationFn: (reason) => bankingService.rejectPayment(paymentUuid, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: paymentQueryKey(paymentUuid) });
      queryClient.invalidateQueries({ queryKey: paymentsByCompanyQueryKey(companyUuid) });
    },
  });
}

export function usePostPayment(companyUuid: string, paymentUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<PaymentResponseDto, ApiError, void>({
    mutationFn: () => bankingService.postPayment(paymentUuid),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: paymentQueryKey(paymentUuid) });
      queryClient.invalidateQueries({ queryKey: paymentsByCompanyQueryKey(companyUuid) });
    },
  });
}
