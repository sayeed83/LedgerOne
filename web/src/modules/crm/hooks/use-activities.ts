"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  ActivityResponseDto,
  CancelActivityDto,
  CompleteActivityDto,
  CreateActivityDto,
  ListActivitiesFilterDto,
  UpdateActivityDto,
} from "@ledgerone/shared-types";
import * as crmService from "@/services/crm.service";
import type { ApiError } from "@/services/api-client";

export function useActivitiesByCompany(
  companyUuid: string | null,
  filter: ListActivitiesFilterDto = {},
) {
  return useQuery<ActivityResponseDto[], ApiError>({
    queryKey: [
      "crm",
      "activities",
      companyUuid,
      filter.status ?? "all",
      filter.leadUuid ?? "all",
      filter.opportunityUuid ?? "all",
      filter.crmCustomerUuid ?? "all",
    ],
    queryFn: () => crmService.listActivitiesByCompany(companyUuid!, filter),
    enabled: Boolean(companyUuid),
  });
}

export function useActivity(activityUuid: string) {
  return useQuery<ActivityResponseDto, ApiError>({
    queryKey: ["crm", "activity", activityUuid],
    queryFn: () => crmService.getActivity(activityUuid),
    enabled: Boolean(activityUuid),
  });
}

export function useCreateActivity(companyUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<ActivityResponseDto, ApiError, CreateActivityDto>({
    mutationFn: (payload) => crmService.createActivity(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["crm", "activities", companyUuid] });
    },
  });
}

export function useUpdateActivity(companyUuid: string, activityUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<ActivityResponseDto, ApiError, UpdateActivityDto>({
    mutationFn: (payload) => crmService.updateActivity(activityUuid, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["crm", "activity", activityUuid] });
      void queryClient.invalidateQueries({ queryKey: ["crm", "activities", companyUuid] });
    },
  });
}

export function useCompleteActivity(companyUuid: string, activityUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<ActivityResponseDto, ApiError, CompleteActivityDto>({
    mutationFn: (payload) => crmService.completeActivity(activityUuid, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["crm", "activity", activityUuid] });
      void queryClient.invalidateQueries({ queryKey: ["crm", "activities", companyUuid] });
    },
  });
}

export function useCancelActivity(companyUuid: string, activityUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<ActivityResponseDto, ApiError, CancelActivityDto>({
    mutationFn: (payload) => crmService.cancelActivity(activityUuid, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["crm", "activity", activityUuid] });
      void queryClient.invalidateQueries({ queryKey: ["crm", "activities", companyUuid] });
    },
  });
}
