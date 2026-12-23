import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  BankAccountResponseDto,
  BankAccountStatus,
  CreateBankAccountDto,
  UpdateBankAccountDto,
} from "@ledgerone/shared-types";
import * as bankingService from "@/services/banking.service";
import type { ApiError } from "@/services/api-client";

export function bankAccountsByCompanyQueryKey(companyUuid?: string, status?: BankAccountStatus) {
  return ["banking", "bank-accounts", "by-company", companyUuid ?? "none", status ?? "all"] as const;
}

export function bankAccountQueryKey(bankAccountUuid: string) {
  return ["banking", "bank-account", bankAccountUuid] as const;
}

export function useBankAccountsByCompany(companyUuid: string | null, status?: BankAccountStatus) {
  return useQuery<BankAccountResponseDto[], ApiError>({
    queryKey: bankAccountsByCompanyQueryKey(companyUuid ?? undefined, status),
    queryFn: () => bankingService.listBankAccountsByCompany(companyUuid as string, status),
    enabled: Boolean(companyUuid),
  });
}

export function useBankAccount(bankAccountUuid: string | null) {
  return useQuery<BankAccountResponseDto, ApiError>({
    queryKey: bankAccountQueryKey(bankAccountUuid ?? ""),
    queryFn: () => bankingService.getBankAccount(bankAccountUuid as string),
    enabled: Boolean(bankAccountUuid),
  });
}

export function useCreateBankAccount(companyUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<BankAccountResponseDto, ApiError, CreateBankAccountDto>({
    mutationFn: (payload) => bankingService.createBankAccount(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: bankAccountsByCompanyQueryKey(companyUuid) });
      queryClient.invalidateQueries({ queryKey: ["banking", "bank-accounts"] });
    },
  });
}

export function useUpdateBankAccount(companyUuid: string, bankAccountUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<BankAccountResponseDto, ApiError, UpdateBankAccountDto>({
    mutationFn: (payload) => bankingService.updateBankAccount(bankAccountUuid, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: bankAccountQueryKey(bankAccountUuid) });
      queryClient.invalidateQueries({ queryKey: bankAccountsByCompanyQueryKey(companyUuid) });
      queryClient.invalidateQueries({ queryKey: ["banking", "bank-accounts"] });
    },
  });
}

export function useDeactivateBankAccount(companyUuid: string, bankAccountUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<BankAccountResponseDto, ApiError, void>({
    mutationFn: () => bankingService.deactivateBankAccount(bankAccountUuid),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: bankAccountQueryKey(bankAccountUuid) });
      queryClient.invalidateQueries({ queryKey: bankAccountsByCompanyQueryKey(companyUuid) });
      queryClient.invalidateQueries({ queryKey: ["banking", "bank-accounts"] });
    },
  });
}
