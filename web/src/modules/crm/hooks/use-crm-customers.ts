"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  AssignCrmCustomerOwnerDto,
  CreateCrmCustomerDto,
  CrmCustomerResponseDto,
  LinkSalesCustomerDto,
  UpdateCrmCustomerDto,
} from "@ledgerone/shared-types";
import * as crmService from "@/services/crm.service";
import type { ApiError } from "@/services/api-client";

export function useCrmCustomersByCompany(companyUuid: string | null, ownerUserUuid?: string) {
  return useQuery<CrmCustomerResponseDto[], ApiError>({
    queryKey: ["crm", "customers", companyUuid, ownerUserUuid ?? "all"],
    queryFn: () => crmService.listCrmCustomersByCompany(companyUuid!, ownerUserUuid),
    enabled: Boolean(companyUuid),
  });
}

export function useCrmCustomer(crmCustomerUuid: string) {
  return useQuery<CrmCustomerResponseDto, ApiError>({
    queryKey: ["crm", "customer", crmCustomerUuid],
    queryFn: () => crmService.getCrmCustomer(crmCustomerUuid),
    enabled: Boolean(crmCustomerUuid),
  });
}

export function useCreateCrmCustomer(companyUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<CrmCustomerResponseDto, ApiError, CreateCrmCustomerDto>({
    mutationFn: (payload) => crmService.createCrmCustomer(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["crm", "customers", companyUuid] });
    },
  });
}

export function useUpdateCrmCustomer(companyUuid: string, crmCustomerUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<CrmCustomerResponseDto, ApiError, UpdateCrmCustomerDto>({
    mutationFn: (payload) => crmService.updateCrmCustomer(crmCustomerUuid, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["crm", "customer", crmCustomerUuid] });
      void queryClient.invalidateQueries({ queryKey: ["crm", "customers", companyUuid] });
    },
  });
}

export function useAssignCrmCustomerOwner(companyUuid: string, crmCustomerUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<CrmCustomerResponseDto, ApiError, AssignCrmCustomerOwnerDto>({
    mutationFn: (payload) => crmService.assignCrmCustomerOwner(crmCustomerUuid, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["crm", "customer", crmCustomerUuid] });
      void queryClient.invalidateQueries({ queryKey: ["crm", "customers", companyUuid] });
    },
  });
}

export function useLinkSalesCustomer(companyUuid: string, crmCustomerUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<CrmCustomerResponseDto, ApiError, LinkSalesCustomerDto>({
    mutationFn: (payload) => crmService.linkSalesCustomer(crmCustomerUuid, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["crm", "customer", crmCustomerUuid] });
      void queryClient.invalidateQueries({ queryKey: ["crm", "customers", companyUuid] });
    },
  });
}
