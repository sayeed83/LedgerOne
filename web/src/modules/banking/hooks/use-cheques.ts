import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { ChequeResponseDto, CreateChequeDto } from "@ledgerone/shared-types";
import * as bankingService from "@/services/banking.service";
import type { ApiError } from "@/services/api-client";

export function chequesByCompanyQueryKey(companyUuid?: string) {
  return ["banking", "cheques", "by-company", companyUuid ?? "none"] as const;
}

export function chequeQueryKey(chequeUuid: string) {
  return ["banking", "cheque", chequeUuid] as const;
}

export function useChequesByCompany(companyUuid: string | null) {
  return useQuery<ChequeResponseDto[], ApiError>({
    queryKey: chequesByCompanyQueryKey(companyUuid ?? undefined),
    queryFn: () => bankingService.listChequesByCompany(companyUuid as string),
    enabled: Boolean(companyUuid),
  });
}

export function useCheque(chequeUuid: string | null) {
  return useQuery<ChequeResponseDto, ApiError>({
    queryKey: chequeQueryKey(chequeUuid ?? ""),
    queryFn: () => bankingService.getCheque(chequeUuid as string),
    enabled: Boolean(chequeUuid),
  });
}

export function useCreateCheque(companyUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<ChequeResponseDto, ApiError, CreateChequeDto>({
    mutationFn: (payload) => bankingService.createCheque(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: chequesByCompanyQueryKey(companyUuid) });
      queryClient.invalidateQueries({ queryKey: ["banking", "cheques"] });
    },
  });
}

export function useClearCheque(companyUuid: string, chequeUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<ChequeResponseDto, ApiError, void>({
    mutationFn: () => bankingService.clearCheque(chequeUuid),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: chequeQueryKey(chequeUuid) });
      queryClient.invalidateQueries({ queryKey: chequesByCompanyQueryKey(companyUuid) });
    },
  });
}

export function useBounceCheque(companyUuid: string, chequeUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<ChequeResponseDto, ApiError, string | undefined>({
    mutationFn: (reason) => bankingService.bounceCheque(chequeUuid, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: chequeQueryKey(chequeUuid) });
      queryClient.invalidateQueries({ queryKey: chequesByCompanyQueryKey(companyUuid) });
    },
  });
}

export function useCancelCheque(companyUuid: string, chequeUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<ChequeResponseDto, ApiError, string | undefined>({
    mutationFn: (reason) => bankingService.cancelCheque(chequeUuid, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: chequeQueryKey(chequeUuid) });
      queryClient.invalidateQueries({ queryKey: chequesByCompanyQueryKey(companyUuid) });
    },
  });
}
