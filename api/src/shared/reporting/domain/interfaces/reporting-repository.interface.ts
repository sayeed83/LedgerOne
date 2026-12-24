import {
  CreateDashboardProps,
  CreateKpiProps,
  Dashboard,
  FinancialOverviewSnapshot,
  KpiDefinition,
  OperationalReportSnapshot,
  UpdateDashboardProps,
  UpdateKpiProps,
} from "../entities/reporting.entities";

export interface IReportingRepository {
  getFinancialOverview(tenantId: bigint, companyUuid: string): Promise<FinancialOverviewSnapshot>;
  getOperationalSnapshot(tenantId: bigint, companyUuid: string): Promise<OperationalReportSnapshot>;

  createDashboard(tenantId: bigint, props: CreateDashboardProps): Promise<Dashboard>;
  updateDashboard(tenantId: bigint, uuid: string, props: UpdateDashboardProps): Promise<Dashboard>;
  findDashboardByUuid(tenantId: bigint, uuid: string): Promise<Dashboard | null>;
  findDashboardByName(tenantId: bigint, companyUuid: string, name: string): Promise<Dashboard | null>;
  listDashboardsByCompany(tenantId: bigint, companyUuid: string): Promise<Dashboard[]>;

  createKpi(tenantId: bigint, props: CreateKpiProps): Promise<KpiDefinition>;
  updateKpi(tenantId: bigint, uuid: string, props: UpdateKpiProps): Promise<KpiDefinition>;
  findKpiByUuid(tenantId: bigint, uuid: string): Promise<KpiDefinition | null>;
  findKpiByCode(tenantId: bigint, companyUuid: string, code: string): Promise<KpiDefinition | null>;
  listKpisByCompany(tenantId: bigint, companyUuid: string): Promise<KpiDefinition[]>;
}
