"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  CreateOpportunityDto,
  CreateOpportunityFromLeadDto,
  LoseOpportunityDto,
  OpportunityResponseDto,
  OpportunityStage,
  UpdateOpportunityDto,
  UpdateOpportunityStageDto,
  WinOpportunityDto,
} from "@ledgerone/shared-types";
import * as crmService from "@/services/crm.service";
import type { ApiError } from "@/services/api-client";

export function useOpportunitiesByCompany(companyUuid: string | null, stage?: OpportunityStage) {
  return useQuery<OpportunityResponseDto[], ApiError>({
    queryKey: ["crm", "opportunities", companyUuid, stage ?? "all"],
    queryFn: () => crmService.listOpportunitiesByCompany(companyUuid!, stage),
    enabled: Boolean(companyUuid),
  });
}

export function useOpportunity(opportunityUuid: string) {
  return useQuery<OpportunityResponseDto, ApiError>({
    queryKey: ["crm", "opportunity", opportunityUuid],
    queryFn: () => crmService.getOpportunity(opportunityUuid),
    enabled: Boolean(opportunityUuid),
  });
}

export function useCreateOpportunity(companyUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<OpportunityResponseDto, ApiError, CreateOpportunityDto>({
    mutationFn: (payload) => crmService.createOpportunity(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["crm", "opportunities", companyUuid] });
    },
  });
}

export function useCreateOpportunityFromLead(companyUuid: string, leadUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<OpportunityResponseDto, ApiError, CreateOpportunityFromLeadDto>({
    mutationFn: (payload) => crmService.createOpportunityFromLead(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["crm", "opportunities", companyUuid] });
      void queryClient.invalidateQueries({ queryKey: ["crm", "lead", leadUuid] });
      void queryClient.invalidateQueries({ queryKey: ["crm", "leads", companyUuid] });
    },
  });
}

export function useUpdateOpportunity(companyUuid: string, opportunityUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<OpportunityResponseDto, ApiError, UpdateOpportunityDto>({
    mutationFn: (payload) => crmService.updateOpportunity(opportunityUuid, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["crm", "opportunity", opportunityUuid] });
      void queryClient.invalidateQueries({ queryKey: ["crm", "opportunities", companyUuid] });
    },
  });
}

export function useUpdateOpportunityStage(companyUuid: string, opportunityUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<OpportunityResponseDto, ApiError, UpdateOpportunityStageDto>({
    mutationFn: (payload) => crmService.updateOpportunityStage(opportunityUuid, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["crm", "opportunity", opportunityUuid] });
      void queryClient.invalidateQueries({ queryKey: ["crm", "opportunities", companyUuid] });
    },
  });
}

export function useWinOpportunity(companyUuid: string, opportunityUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<OpportunityResponseDto, ApiError, WinOpportunityDto>({
    mutationFn: (payload) => crmService.winOpportunity(opportunityUuid, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["crm", "opportunity", opportunityUuid] });
      void queryClient.invalidateQueries({ queryKey: ["crm", "opportunities", companyUuid] });
    },
  });
}

export function useLoseOpportunity(companyUuid: string, opportunityUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<OpportunityResponseDto, ApiError, LoseOpportunityDto>({
    mutationFn: (payload) => crmService.loseOpportunity(opportunityUuid, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["crm", "opportunity", opportunityUuid] });
      void queryClient.invalidateQueries({ queryKey: ["crm", "opportunities", companyUuid] });
    },
  });
}
