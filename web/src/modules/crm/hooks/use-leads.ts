"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  ConvertLeadDto,
  CreateLeadDto,
  DisqualifyLeadDto,
  LeadResponseDto,
  LeadStatus,
  UpdateLeadDto,
} from "@ledgerone/shared-types";
import * as crmService from "@/services/crm.service";
import type { ApiError } from "@/services/api-client";

export function useLeadsByCompany(companyUuid: string | null, status?: LeadStatus) {
  return useQuery<LeadResponseDto[], ApiError>({
    queryKey: ["crm", "leads", companyUuid, status ?? "all"],
    queryFn: () => crmService.listLeadsByCompany(companyUuid!, status),
    enabled: Boolean(companyUuid),
  });
}

export function useLead(leadUuid: string) {
  return useQuery<LeadResponseDto, ApiError>({
    queryKey: ["crm", "lead", leadUuid],
    queryFn: () => crmService.getLead(leadUuid),
    enabled: Boolean(leadUuid),
  });
}

export function useCreateLead(companyUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<LeadResponseDto, ApiError, CreateLeadDto>({
    mutationFn: (payload) => crmService.createLead(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["crm", "leads", companyUuid] });
    },
  });
}

export function useUpdateLead(companyUuid: string, leadUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<LeadResponseDto, ApiError, UpdateLeadDto>({
    mutationFn: (payload) => crmService.updateLead(leadUuid, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["crm", "lead", leadUuid] });
      void queryClient.invalidateQueries({ queryKey: ["crm", "leads", companyUuid] });
    },
  });
}

export function useContactLead(companyUuid: string, leadUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<LeadResponseDto, ApiError, void>({
    mutationFn: () => crmService.contactLead(leadUuid),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["crm", "lead", leadUuid] });
      void queryClient.invalidateQueries({ queryKey: ["crm", "leads", companyUuid] });
    },
  });
}

export function useQualifyLead(companyUuid: string, leadUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<LeadResponseDto, ApiError, void>({
    mutationFn: () => crmService.qualifyLead(leadUuid),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["crm", "lead", leadUuid] });
      void queryClient.invalidateQueries({ queryKey: ["crm", "leads", companyUuid] });
    },
  });
}

export function useDisqualifyLead(companyUuid: string, leadUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<LeadResponseDto, ApiError, DisqualifyLeadDto>({
    mutationFn: (payload) => crmService.disqualifyLead(leadUuid, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["crm", "lead", leadUuid] });
      void queryClient.invalidateQueries({ queryKey: ["crm", "leads", companyUuid] });
    },
  });
}

export function useConvertLead(companyUuid: string, leadUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<LeadResponseDto, ApiError, ConvertLeadDto>({
    mutationFn: (payload) => crmService.convertLead(leadUuid, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["crm", "lead", leadUuid] });
      void queryClient.invalidateQueries({ queryKey: ["crm", "leads", companyUuid] });
    },
  });
}
