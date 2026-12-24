"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type {
  CreateDashboardDto,
  CreateKpiDto,
  DashboardResponseDto,
  ExecutiveDashboardResponseDto,
  FinancialOverviewResponseDto,
  KpiResponseDto,
  OperationalReportResponseDto,
  UpdateDashboardDto,
  UpdateKpiDto,
} from "@ledgerone/shared-types";
import type { ApiError } from "@/services/api-client";
import * as reportingService from "@/services/reporting.service";

export function useFinancialOverview(companyUuid: string | null) {
  return useQuery<FinancialOverviewResponseDto, ApiError>({
    queryKey: ["reporting", "financial-overview", companyUuid],
    queryFn: () => reportingService.getFinancialOverview(companyUuid!),
    enabled: Boolean(companyUuid),
  });
}

export function useOperationalReport(companyUuid: string | null) {
  return useQuery<OperationalReportResponseDto, ApiError>({
    queryKey: ["reporting", "operational", companyUuid],
    queryFn: () => reportingService.getOperationalReport(companyUuid!),
    enabled: Boolean(companyUuid),
  });
}

export function useExecutiveDashboard(companyUuid: string | null) {
  return useQuery<ExecutiveDashboardResponseDto, ApiError>({
    queryKey: ["reporting", "executive-dashboard", companyUuid],
    queryFn: () => reportingService.getExecutiveDashboard(companyUuid!),
    enabled: Boolean(companyUuid),
  });
}

export function useDashboardsByCompany(companyUuid: string | null) {
  return useQuery<DashboardResponseDto[], ApiError>({
    queryKey: ["reporting", "dashboards", companyUuid],
    queryFn: () => reportingService.listDashboards(companyUuid!),
    enabled: Boolean(companyUuid),
  });
}

export function useCreateDashboard(companyUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<DashboardResponseDto, ApiError, Omit<CreateDashboardDto, "companyUuid">>({
    mutationFn: (payload) => reportingService.createDashboard({ ...payload, companyUuid }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["reporting", "dashboards", companyUuid] });
    },
  });
}

export function useUpdateDashboard(companyUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<
    DashboardResponseDto,
    ApiError,
    { dashboardUuid: string; payload: UpdateDashboardDto }
  >({
    mutationFn: ({ dashboardUuid, payload }) =>
      reportingService.updateDashboard(dashboardUuid, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["reporting", "dashboards", companyUuid] });
    },
  });
}

export function useKpisByCompany(companyUuid: string | null) {
  return useQuery<KpiResponseDto[], ApiError>({
    queryKey: ["reporting", "kpis", companyUuid],
    queryFn: () => reportingService.listKpis(companyUuid!),
    enabled: Boolean(companyUuid),
  });
}

export function useCreateKpi(companyUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<KpiResponseDto, ApiError, Omit<CreateKpiDto, "companyUuid">>({
    mutationFn: (payload) => reportingService.createKpi({ ...payload, companyUuid }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["reporting", "kpis", companyUuid] });
    },
  });
}

export function useUpdateKpi(companyUuid: string) {
  const queryClient = useQueryClient();
  return useMutation<KpiResponseDto, ApiError, { kpiUuid: string; payload: UpdateKpiDto }>({
    mutationFn: ({ kpiUuid, payload }) => reportingService.updateKpi(kpiUuid, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["reporting", "kpis", companyUuid] });
    },
  });
}
