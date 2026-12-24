import type { IAuthorizationPermissionCheckContract } from "../../../authorization/module.manifest";
import {
  Dashboard,
  FinancialOverviewSnapshot,
  KpiDefinition,
  OperationalReportSnapshot,
} from "../../domain/entities/reporting.entities";
import { KpiCadence, KpiMetricKey, KpiUnit } from "../../domain/enums/reporting.enums";
import { IReportingRepository } from "../../domain/interfaces/reporting-repository.interface";

export const TENANT_ID = 1n;
export const COMPANY_UUID = "11111111-1111-4111-8111-111111111111";
export const USER_UUID = "22222222-2222-4222-8222-222222222222";
export const DASHBOARD_UUID = "33333333-3333-4333-8333-333333333333";
export const KPI_UUID = "44444444-4444-4444-8444-444444444444";

export function buildFinancialOverview(
  overrides: Partial<FinancialOverviewSnapshot> = {},
): FinancialOverviewSnapshot {
  return {
    companyUuid: COMPANY_UUID,
    reportStatus: "PROVISIONAL_UNAUDITED",
    statusReason: "2 Fiscal Period(s) remain Open, Soft-Closed, or Reopened (Ch.81.8).",
    openFiscalPeriodsCount: 2,
    closedFiscalPeriodsCount: 1,
    postedJournalEntriesCount: 10,
    totalPostedDebit: "15000.0000",
    totalPostedCredit: "15000.0000",
    generatedAt: new Date("2026-12-24T05:00:00.000Z"),
    ...overrides,
  };
}

export function buildOperationalSnapshot(
  overrides: Partial<OperationalReportSnapshot> = {},
): OperationalReportSnapshot {
  return {
    companyUuid: COMPANY_UUID,
    generatedAt: new Date("2026-12-24T05:00:00.000Z"),
    freshness: "REAL_TIME",
    sales: {
      openQuotations: 3,
      openOrders: 2,
      postedInvoicesCount: 5,
      postedInvoicesTotal: "10000.0000",
      outstandingAr: "2500.0000",
      openReturns: 1,
    },
    purchase: {
      pendingRequests: 2,
      openOrders: 1,
      postedBillsCount: 4,
      postedBillsTotal: "6000.0000",
      outstandingAp: "1200.0000",
    },
    inventory: {
      activeProducts: 12,
      warehouses: 2,
      stockRecords: 20,
      zeroStockRecords: 3,
    },
    banking: {
      activeBankAccounts: 2,
      issuedCheques: 1,
      pendingPayments: 1,
    },
    crm: {
      totalLeads: 10,
      qualifiedLeads: 4,
      convertedLeads: 3,
      openOpportunities: 5,
      pipelineValue: "50000.0000",
      weightedForecast: "22500.0000",
      crmCustomers: 6,
    },
    payroll: {
      activeEmployees: 8,
      unlockedAttendanceRecords: 4,
      pendingLeaveRequests: 2,
      latestRunGrossPay: "18000.0000",
      latestRunNetPay: "14500.0000",
    },
    ...overrides,
  };
}

export function buildDashboard(overrides: Partial<{
  uuid: string;
  companyUuid: string;
  name: string;
  description: string | null;
  roleName: string;
  isDefault: boolean;
  widgets: string[];
}> = {}): Dashboard {
  const now = new Date("2026-12-24T05:00:00.000Z");
  return new Dashboard(
    1n,
    overrides.uuid ?? DASHBOARD_UUID,
    TENANT_ID,
    overrides.companyUuid ?? COMPANY_UUID,
    overrides.name ?? "Executive Overview",
    overrides.description ?? "Cross-module summary dashboard",
    overrides.roleName ?? "Accountant",
    overrides.isDefault ?? true,
    overrides.widgets ?? ["FINANCIAL_OVERVIEW", "SALES_SUMMARY", "KPI_TRACKER"],
    now,
    now,
    null,
    null,
    null,
  );
}

export function buildKpi(overrides: Partial<{
  uuid: string;
  companyUuid: string;
  code: string;
  name: string;
  formulaDescription: string;
  metricKey: KpiMetricKey;
  unit: KpiUnit;
  targetValue: string | null;
  cadence: KpiCadence;
  isActive: boolean;
}> = {}): KpiDefinition {
  const now = new Date("2026-12-24T05:00:00.000Z");
  return new KpiDefinition(
    1n,
    overrides.uuid ?? KPI_UUID,
    TENANT_ID,
    overrides.companyUuid ?? COMPANY_UUID,
    overrides.code ?? "KPI_REV",
    overrides.name ?? "Posted Net Revenue",
    overrides.formulaDescription ?? "Sum of posted Sales Invoices total amount.",
    overrides.metricKey ?? KpiMetricKey.NetRevenue,
    overrides.unit ?? KpiUnit.Currency,
    overrides.targetValue === undefined ? "8000.0000" : overrides.targetValue,
    overrides.cadence ?? KpiCadence.Monthly,
    overrides.isActive ?? true,
    now,
    now,
    null,
    null,
    null,
  );
}

export function createFakeReportingRepository(): jest.Mocked<IReportingRepository> {
  return {
    getFinancialOverview: jest.fn(async (_tenantId, _companyUuid) => buildFinancialOverview()),
    getOperationalSnapshot: jest.fn(async (_tenantId, _companyUuid) => buildOperationalSnapshot()),
    createDashboard: jest.fn(async (_tenantId, props) =>
      buildDashboard({
        companyUuid: props.companyUuid,
        name: props.name,
        description: props.description ?? null,
        roleName: props.roleName,
        isDefault: props.isDefault ?? false,
        widgets: props.widgets,
      }),
    ),
    updateDashboard: jest.fn(async (_tenantId, uuid, props) =>
      buildDashboard({
        uuid,
        name: props.name,
        description: props.description,
        roleName: props.roleName,
        isDefault: props.isDefault,
        widgets: props.widgets,
      }),
    ),
    findDashboardByUuid: jest.fn(async (_tenantId, _uuid) => buildDashboard()),
    findDashboardByName: jest.fn(async (_tenantId, _companyUuid, _name) => null),
    listDashboardsByCompany: jest.fn(async (_tenantId, _companyUuid) => [buildDashboard()]),
    createKpi: jest.fn(async (_tenantId, props) =>
      buildKpi({
        companyUuid: props.companyUuid,
        code: props.code,
        name: props.name,
        formulaDescription: props.formulaDescription,
        metricKey: props.metricKey,
        unit: props.unit,
        targetValue: props.targetValue ?? null,
        cadence: props.cadence ?? KpiCadence.Monthly,
        isActive: props.isActive ?? true,
      }),
    ),
    updateKpi: jest.fn(async (_tenantId, uuid, props) =>
      buildKpi({
        uuid,
        name: props.name,
        formulaDescription: props.formulaDescription,
        targetValue: props.targetValue,
        cadence: props.cadence,
        isActive: props.isActive,
      }),
    ),
    findKpiByUuid: jest.fn(async (_tenantId, _uuid) => buildKpi()),
    findKpiByCode: jest.fn(async (_tenantId, _companyUuid, _code) => null),
    listKpisByCompany: jest.fn(async (_tenantId, _companyUuid) => [buildKpi()]),
  };
}

export function createAllowAllPermissions(): IAuthorizationPermissionCheckContract {
  return {
    hasPermission: jest.fn(async () => true),
  };
}
