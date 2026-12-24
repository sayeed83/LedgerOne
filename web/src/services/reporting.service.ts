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
import { apiClient } from "./api-client";

interface Envelope<T> {
  data: T;
}

export async function getFinancialOverview(
  companyUuid: string,
): Promise<FinancialOverviewResponseDto> {
  const response = await apiClient.get<Envelope<FinancialOverviewResponseDto>>(
    "/reports/financial/overview",
    { params: { companyUuid } },
  );
  return response.data.data;
}

export async function getOperationalReport(
  companyUuid: string,
): Promise<OperationalReportResponseDto> {
  const response = await apiClient.get<Envelope<OperationalReportResponseDto>>(
    "/reports/operational",
    { params: { companyUuid } },
  );
  return response.data.data;
}

export async function getExecutiveDashboard(
  companyUuid: string,
): Promise<ExecutiveDashboardResponseDto> {
  const response = await apiClient.get<Envelope<ExecutiveDashboardResponseDto>>(
    "/dashboards/executive",
    { params: { companyUuid } },
  );
  return response.data.data;
}

export async function listDashboards(companyUuid: string): Promise<DashboardResponseDto[]> {
  const response = await apiClient.get<Envelope<DashboardResponseDto[]>>("/dashboards", {
    params: { companyUuid },
  });
  return response.data.data;
}

export async function createDashboard(payload: CreateDashboardDto): Promise<DashboardResponseDto> {
  const response = await apiClient.post<Envelope<DashboardResponseDto>>("/dashboards", payload);
  return response.data.data;
}

export async function updateDashboard(
  dashboardUuid: string,
  payload: UpdateDashboardDto,
): Promise<DashboardResponseDto> {
  const response = await apiClient.put<Envelope<DashboardResponseDto>>(
    `/dashboards/${dashboardUuid}`,
    payload,
  );
  return response.data.data;
}

export async function listKpis(companyUuid: string): Promise<KpiResponseDto[]> {
  const response = await apiClient.get<Envelope<KpiResponseDto[]>>("/kpis", {
    params: { companyUuid },
  });
  return response.data.data;
}

export async function createKpi(payload: CreateKpiDto): Promise<KpiResponseDto> {
  const response = await apiClient.post<Envelope<KpiResponseDto>>("/kpis", payload);
  return response.data.data;
}

export async function updateKpi(kpiUuid: string, payload: UpdateKpiDto): Promise<KpiResponseDto> {
  const response = await apiClient.put<Envelope<KpiResponseDto>>(`/kpis/${kpiUuid}`, payload);
  return response.data.data;
}
