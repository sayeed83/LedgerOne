import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  CreateVendorRequestDto,
  UpdateVendorBankingRequestDto,
  UpdateVendorRequestDto,
  UpdateVendorStatusRequestDto,
  VendorResponseDto,
} from "@ledgerone/shared-types";
import * as purchaseService from "@/services/purchase.service";
import type { ApiError } from "@/services/api-client";

export function vendorsByCompanyQueryKey(companyUuid?: string) {
  return ["purchase", "vendors", "by-company", companyUuid ?? "none"] as const;
}

export function vendorQueryKey(vendorUuid: string) {
  return ["purchase", "vendor", vendorUuid] as const;
}

export function useVendorsByCompany(companyUuid: string | null) {
  return useQuery<VendorResponseDto[], ApiError>({
    queryKey: vendorsByCompanyQueryKey(companyUuid ?? undefined),
    queryFn: () => purchaseService.listVendorsByCompany(companyUuid as string),
    enabled: Boolean(companyUuid),
  });
}

export function useVendor(vendorUuid: string | null) {
  return useQuery<VendorResponseDto, ApiError>({
    queryKey: vendorQueryKey(vendorUuid ?? ""),
    queryFn: () => purchaseService.getVendor(vendorUuid as string),
    enabled: Boolean(vendorUuid),
  });
}

export function useCreateVendor(companyUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<VendorResponseDto, ApiError, CreateVendorRequestDto>({
    mutationFn: (payload) => purchaseService.createVendor(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: vendorsByCompanyQueryKey(companyUuid) });
    },
  });
}

export function useUpdateVendor(companyUuid: string, vendorUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<VendorResponseDto, ApiError, UpdateVendorRequestDto>({
    mutationFn: (payload) => purchaseService.updateVendor(vendorUuid, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: vendorQueryKey(vendorUuid) });
      queryClient.invalidateQueries({ queryKey: vendorsByCompanyQueryKey(companyUuid) });
    },
  });
}

export function useQualifyVendor(companyUuid: string, vendorUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<VendorResponseDto, ApiError, void>({
    mutationFn: () => purchaseService.qualifyVendor(vendorUuid),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: vendorQueryKey(vendorUuid) });
      queryClient.invalidateQueries({ queryKey: vendorsByCompanyQueryKey(companyUuid) });
    },
  });
}

export function useUpdateVendorStatus(companyUuid: string, vendorUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<VendorResponseDto, ApiError, UpdateVendorStatusRequestDto>({
    mutationFn: (payload) => purchaseService.updateVendorStatus(vendorUuid, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: vendorQueryKey(vendorUuid) });
      queryClient.invalidateQueries({ queryKey: vendorsByCompanyQueryKey(companyUuid) });
    },
  });
}

export function useUpdateVendorBanking(companyUuid: string, vendorUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<VendorResponseDto, ApiError, UpdateVendorBankingRequestDto>({
    mutationFn: (payload) => purchaseService.updateVendorBanking(vendorUuid, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: vendorQueryKey(vendorUuid) });
      queryClient.invalidateQueries({ queryKey: vendorsByCompanyQueryKey(companyUuid) });
    },
  });
}
