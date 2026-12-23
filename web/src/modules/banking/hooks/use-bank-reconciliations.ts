import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  BankReconciliationResponseDto,
  CreateBankReconciliationDto,
  MatchBankReconciliationDto,
} from "@ledgerone/shared-types";
import * as bankingService from "@/services/banking.service";
import type { ApiError } from "@/services/api-client";

export function reconciliationsByCompanyQueryKey(companyUuid?: string) {
  return ["banking", "reconciliations", "by-company", companyUuid ?? "none"] as const;
}

export function reconciliationQueryKey(reconciliationUuid: string) {
  return ["banking", "reconciliation", reconciliationUuid] as const;
}

export function useReconciliationsByCompany(companyUuid: string | null) {
  return useQuery<BankReconciliationResponseDto[], ApiError>({
    queryKey: reconciliationsByCompanyQueryKey(companyUuid ?? undefined),
    queryFn: () => bankingService.listReconciliationsByCompany(companyUuid as string),
    enabled: Boolean(companyUuid),
  });
}

export function useReconciliation(reconciliationUuid: string | null) {
  return useQuery<BankReconciliationResponseDto, ApiError>({
    queryKey: reconciliationQueryKey(reconciliationUuid ?? ""),
    queryFn: () => bankingService.getReconciliation(reconciliationUuid as string),
    enabled: Boolean(reconciliationUuid),
  });
}

export function useCreateReconciliation(companyUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<BankReconciliationResponseDto, ApiError, CreateBankReconciliationDto>({
    mutationFn: (payload) => bankingService.createReconciliation(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: reconciliationsByCompanyQueryKey(companyUuid) });
      queryClient.invalidateQueries({ queryKey: ["banking", "reconciliations"] });
    },
  });
}

export function useMatchReconciliation(companyUuid: string, reconciliationUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<BankReconciliationResponseDto, ApiError, MatchBankReconciliationDto>({
    mutationFn: (payload) => bankingService.matchReconciliation(reconciliationUuid, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: reconciliationQueryKey(reconciliationUuid) });
      queryClient.invalidateQueries({ queryKey: reconciliationsByCompanyQueryKey(companyUuid) });
    },
  });
}

export function usePostReconciliationAdjustment(companyUuid: string, reconciliationUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<
    BankReconciliationResponseDto,
    ApiError,
    { lineUuid: string; counterAccountUuid: string }
  >({
    mutationFn: ({ lineUuid, counterAccountUuid }) =>
      bankingService.postReconciliationAdjustment(reconciliationUuid, lineUuid, counterAccountUuid),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: reconciliationQueryKey(reconciliationUuid) });
      queryClient.invalidateQueries({ queryKey: reconciliationsByCompanyQueryKey(companyUuid) });
    },
  });
}

export function useCompleteReconciliation(companyUuid: string, reconciliationUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<BankReconciliationResponseDto, ApiError, void>({
    mutationFn: () => bankingService.completeReconciliation(reconciliationUuid),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: reconciliationQueryKey(reconciliationUuid) });
      queryClient.invalidateQueries({ queryKey: reconciliationsByCompanyQueryKey(companyUuid) });
    },
  });
}
