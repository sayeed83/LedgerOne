import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import {
  Dashboard,
  FinancialOverviewSnapshot,
  OperationalReportSnapshot,
} from "../domain/entities/reporting.entities";
import { DASHBOARD_WIDGET_KEYS, KpiMetricKey } from "../domain/enums/reporting.enums";
import {
  DashboardNameExistsError,
  DashboardNotFoundError,
  KpiCodeExistsError,
  KpiNotFoundError,
  ReportingValidationError,
} from "../domain/errors/reporting.errors";
import { IReportingRepository } from "../domain/interfaces/reporting-repository.interface";
import { REPORTING_PERMISSIONS, requireReportingPermission } from "./reporting-authorization";
import {
  CreateDashboardInput,
  CreateKpiInput,
  EnrichedKpiResult,
  ExecutiveDashboardResult,
  ExecutiveWidgetResult,
  FinancialOverviewResult,
  OperationalReportResult,
  UpdateDashboardInput,
  UpdateKpiInput,
} from "./reporting-types";

export interface ReportingServiceDeps {
  repository: IReportingRepository;
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
}

const VALID_WIDGET_KEY_SET = new Set<string>(DASHBOARD_WIDGET_KEYS);

function assertValidWidgets(widgets: string[]): void {
  if (widgets.length === 0) {
    throw new ReportingValidationError("At least one dashboard widget key is required.");
  }
  const seen = new Set<string>();
  for (const key of widgets) {
    if (!VALID_WIDGET_KEY_SET.has(key)) {
      throw new ReportingValidationError(`Unsupported dashboard widget key '${key}'.`);
    }
    if (seen.has(key)) {
      throw new ReportingValidationError(`Duplicate dashboard widget key '${key}'.`);
    }
    seen.add(key);
  }
}

function toNumber(value: string): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function formatDecimal(value: number, scale = 4): string {
  return value.toFixed(scale);
}

function computeKpiMetricValue(
  metricKey: KpiMetricKey,
  snapshot: OperationalReportSnapshot,
  financial: FinancialOverviewSnapshot,
): string {
  switch (metricKey) {
    case KpiMetricKey.NetRevenue:
      return snapshot.sales.postedInvoicesTotal;
    case KpiMetricKey.OutstandingAr:
      return snapshot.sales.outstandingAr;
    case KpiMetricKey.OutstandingAp:
      return snapshot.purchase.outstandingAp;
    case KpiMetricKey.WeightedPipeline:
      return snapshot.crm.weightedForecast;
    case KpiMetricKey.OpenOpportunityCount:
      return String(snapshot.crm.openOpportunities);
    case KpiMetricKey.ActiveEmployees:
      return String(snapshot.payroll.activeEmployees);
    case KpiMetricKey.PayrollGrossCost:
      return snapshot.payroll.latestRunGrossPay;
    case KpiMetricKey.LeadConversionRate: {
      if (snapshot.crm.totalLeads === 0) {
        return "0.00";
      }
      return formatDecimal((snapshot.crm.convertedLeads / snapshot.crm.totalLeads) * 100, 2);
    }
    case KpiMetricKey.GrossMarginPercent: {
      const revenue = toNumber(snapshot.sales.postedInvoicesTotal);
      if (revenue <= 0) {
        return "0.00";
      }
      // Proxy gross margin based on posted billed revenue vs. posted purchase bills (Ch.84 KPI-001 disclosure).
      const cost = toNumber(snapshot.purchase.postedBillsTotal);
      return formatDecimal(((revenue - cost) / revenue) * 100, 2);
    }
    default: {
      // Exhaustiveness safeguard; ensures financial snapshot stays consumed.
      void financial;
      return "0.0000";
    }
  }
}

function buildExecutiveWidgets(
  financial: FinancialOverviewSnapshot,
  operational: OperationalReportSnapshot,
): ExecutiveWidgetResult[] {
  const generatedAt = operational.generatedAt;
  return [
    {
      widgetKey: "FINANCIAL_OVERVIEW",
      title: "Financial Overview",
      freshness: "REAL_TIME",
      generatedAt: financial.generatedAt,
      href: "/accounting/reports",
      metrics: {
        reportStatus: financial.reportStatus,
        postedEntries: financial.postedJournalEntriesCount,
        totalPostedDebit: financial.totalPostedDebit,
        totalPostedCredit: financial.totalPostedCredit,
      },
    },
    {
      widgetKey: "SALES_SUMMARY",
      title: "Sales & Receivables",
      freshness: "REAL_TIME",
      generatedAt,
      href: "/invoices",
      metrics: {
        openQuotations: operational.sales.openQuotations,
        openOrders: operational.sales.openOrders,
        postedInvoicesTotal: operational.sales.postedInvoicesTotal,
        outstandingAr: operational.sales.outstandingAr,
      },
    },
    {
      widgetKey: "PURCHASE_SUMMARY",
      title: "Purchase & Payables",
      freshness: "REAL_TIME",
      generatedAt,
      href: "/purchase-invoices",
      metrics: {
        pendingRequests: operational.purchase.pendingRequests,
        openOrders: operational.purchase.openOrders,
        postedBillsTotal: operational.purchase.postedBillsTotal,
        outstandingAp: operational.purchase.outstandingAp,
      },
    },
    {
      widgetKey: "INVENTORY_SUMMARY",
      title: "Inventory Health",
      freshness: "REAL_TIME",
      generatedAt,
      href: "/inventory/stocks",
      metrics: {
        activeProducts: operational.inventory.activeProducts,
        warehouses: operational.inventory.warehouses,
        stockRecords: operational.inventory.stockRecords,
        zeroStockRecords: operational.inventory.zeroStockRecords,
      },
    },
    {
      widgetKey: "BANKING_SUMMARY",
      title: "Banking & Treasury",
      freshness: "REAL_TIME",
      generatedAt,
      href: "/bank-accounts",
      metrics: {
        activeBankAccounts: operational.banking.activeBankAccounts,
        issuedCheques: operational.banking.issuedCheques,
        pendingPayments: operational.banking.pendingPayments,
      },
    },
    {
      widgetKey: "CRM_PIPELINE",
      title: "CRM Pipeline",
      freshness: "REAL_TIME",
      generatedAt,
      href: "/opportunities",
      metrics: {
        totalLeads: operational.crm.totalLeads,
        openOpportunities: operational.crm.openOpportunities,
        pipelineValue: operational.crm.pipelineValue,
        weightedForecast: operational.crm.weightedForecast,
      },
    },
    {
      widgetKey: "PAYROLL_SUMMARY",
      title: "Workforce & Payroll",
      freshness: "REAL_TIME",
      generatedAt,
      href: "/payroll-runs",
      metrics: {
        activeEmployees: operational.payroll.activeEmployees,
        pendingLeaveRequests: operational.payroll.pendingLeaveRequests,
        latestRunGrossPay: operational.payroll.latestRunGrossPay,
        latestRunNetPay: operational.payroll.latestRunNetPay,
      },
    },
  ];
}

export async function getFinancialOverview(
  input: { tenantId: bigint; userUuid: string; companyUuid: string },
  deps: ReportingServiceDeps,
): Promise<FinancialOverviewResult> {
  await requireReportingPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    REPORTING_PERMISSIONS.reportView,
  );
  const snapshot = await deps.repository.getFinancialOverview(input.tenantId, input.companyUuid);
  const isBalanced =
    Math.abs(toNumber(snapshot.totalPostedDebit) - toNumber(snapshot.totalPostedCredit)) < 0.0001;
  return {
    ...snapshot,
    isBalanced,
    multiCompanyEliminationStatus: "DEFERRED_PER_CH2_22",
    drillDownLinks: [
      {
        label: "Financial Statements",
        href: "/accounting/reports",
        description: "Trial Balance, Profit & Loss, and Balance Sheet from posted Ledger entries.",
      },
      {
        label: "GST Summary",
        href: "/accounting/tax/gst",
        description: "Output tax, reverse charge liability, and Input Tax Credit summary.",
      },
      {
        label: "General Ledger",
        href: "/accounting/ledger",
        description: "Immutable Ledger entry drill-down per Account.",
      },
    ],
  };
}

export async function getOperationalReport(
  input: { tenantId: bigint; userUuid: string; companyUuid: string },
  deps: ReportingServiceDeps,
): Promise<OperationalReportResult> {
  await requireReportingPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    REPORTING_PERMISSIONS.reportView,
  );
  const snapshot = await deps.repository.getOperationalSnapshot(input.tenantId, input.companyUuid);
  return {
    ...snapshot,
    readOnlyNotice:
      "Read-only analytical snapshot (OPR-003). Transactional checks always read live authoritative module records.",
    drillDownLinks: [
      { domain: "SALES", label: "Sales Invoices", href: "/invoices" },
      { domain: "PURCHASE", label: "Purchase Invoices", href: "/purchase-invoices" },
      { domain: "INVENTORY", label: "Stock Balances", href: "/inventory/stocks" },
      { domain: "BANKING", label: "Bank Accounts", href: "/bank-accounts" },
      { domain: "CRM", label: "Opportunities Pipeline", href: "/opportunities" },
      { domain: "PAYROLL", label: "Payroll Runs", href: "/payroll-runs" },
    ],
  };
}

export async function getExecutiveDashboard(
  input: { tenantId: bigint; userUuid: string; companyUuid: string },
  deps: ReportingServiceDeps,
): Promise<ExecutiveDashboardResult> {
  await requireReportingPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    REPORTING_PERMISSIONS.dashboardView,
  );
  const [financial, operational] = await Promise.all([
    deps.repository.getFinancialOverview(input.tenantId, input.companyUuid),
    deps.repository.getOperationalSnapshot(input.tenantId, input.companyUuid),
  ]);
  return {
    companyUuid: input.companyUuid,
    generatedAt: new Date(),
    widgets: buildExecutiveWidgets(financial, operational),
  };
}

export async function listDashboards(
  input: { tenantId: bigint; userUuid: string; companyUuid: string },
  deps: ReportingServiceDeps,
): Promise<Dashboard[]> {
  await requireReportingPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    REPORTING_PERMISSIONS.dashboardView,
  );
  return deps.repository.listDashboardsByCompany(input.tenantId, input.companyUuid);
}

export async function createDashboard(
  input: CreateDashboardInput,
  deps: ReportingServiceDeps,
): Promise<Dashboard> {
  await requireReportingPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    REPORTING_PERMISSIONS.dashboardManage,
  );
  const name = input.name.trim();
  const roleName = input.roleName.trim();
  if (!name) {
    throw new ReportingValidationError("Dashboard name is required.");
  }
  if (!roleName) {
    throw new ReportingValidationError("Dashboard roleName is required.");
  }
  assertValidWidgets(input.widgets);

  const existing = await deps.repository.findDashboardByName(input.tenantId, input.companyUuid, name);
  if (existing) {
    throw new DashboardNameExistsError(input.companyUuid, name);
  }
  return deps.repository.createDashboard(input.tenantId, {
    companyUuid: input.companyUuid,
    name,
    description: input.description?.trim() || null,
    roleName,
    isDefault: input.isDefault ?? false,
    widgets: input.widgets,
  });
}

export async function updateDashboard(
  input: UpdateDashboardInput,
  deps: ReportingServiceDeps,
): Promise<Dashboard> {
  await requireReportingPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    REPORTING_PERMISSIONS.dashboardManage,
  );
  const existing = await deps.repository.findDashboardByUuid(input.tenantId, input.dashboardUuid);
  if (!existing) {
    throw new DashboardNotFoundError(input.dashboardUuid);
  }
  if (input.name !== undefined) {
    const trimmedName = input.name.trim();
    if (!trimmedName) {
      throw new ReportingValidationError("Dashboard name cannot be empty.");
    }
    if (trimmedName !== existing.name) {
      const conflict = await deps.repository.findDashboardByName(
        input.tenantId,
        existing.companyUuid,
        trimmedName,
      );
      if (conflict && conflict.uuid !== existing.uuid) {
        throw new DashboardNameExistsError(existing.companyUuid, trimmedName);
      }
    }
  }
  if (input.roleName !== undefined && !input.roleName.trim()) {
    throw new ReportingValidationError("Dashboard roleName cannot be empty.");
  }
  if (input.widgets !== undefined) {
    assertValidWidgets(input.widgets);
  }
  return deps.repository.updateDashboard(input.tenantId, input.dashboardUuid, {
    name: input.name !== undefined ? input.name.trim() : undefined,
    description: input.description !== undefined ? input.description?.trim() || null : undefined,
    roleName: input.roleName !== undefined ? input.roleName.trim() : undefined,
    isDefault: input.isDefault,
    widgets: input.widgets,
  });
}

export async function listKpis(
  input: { tenantId: bigint; userUuid: string; companyUuid: string },
  deps: ReportingServiceDeps,
): Promise<EnrichedKpiResult[]> {
  await requireReportingPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    REPORTING_PERMISSIONS.kpiView,
  );
  const [kpis, financial, operational] = await Promise.all([
    deps.repository.listKpisByCompany(input.tenantId, input.companyUuid),
    deps.repository.getFinancialOverview(input.tenantId, input.companyUuid),
    deps.repository.getOperationalSnapshot(input.tenantId, input.companyUuid),
  ]);
  const calculatedAt = operational.generatedAt;
  return kpis.map((kpi) => {
    const actualValue = computeKpiMetricValue(kpi.metricKey, operational, financial);
    if (kpi.targetValue === null) {
      return { kpi, actualValue, variance: null, onTarget: null, calculatedAt };
    }
    const actualNum = toNumber(actualValue);
    const targetNum = toNumber(kpi.targetValue);
    const diff = actualNum - targetNum;
    const isLowerBetter = kpi.metricKey === KpiMetricKey.OutstandingAr || kpi.metricKey === KpiMetricKey.OutstandingAp;
    const onTarget = isLowerBetter ? actualNum <= targetNum : actualNum >= targetNum;
    const scale = kpi.unit === "COUNT" ? 0 : kpi.unit === "PERCENT" ? 2 : 4;
    return {
      kpi,
      actualValue,
      variance: formatDecimal(diff, scale),
      onTarget,
      calculatedAt,
    };
  });
}

export async function createKpi(
  input: CreateKpiInput,
  deps: ReportingServiceDeps,
): Promise<EnrichedKpiResult> {
  await requireReportingPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    REPORTING_PERMISSIONS.kpiManage,
  );
  const code = input.code.trim().toUpperCase();
  const name = input.name.trim();
  const formulaDescription = input.formulaDescription.trim();
  if (!code) {
    throw new ReportingValidationError("KPI code is required.");
  }
  if (!name) {
    throw new ReportingValidationError("KPI name is required.");
  }
  if (!formulaDescription) {
    throw new ReportingValidationError("KPI formulaDescription is required (KPI-001).");
  }
  const existing = await deps.repository.findKpiByCode(input.tenantId, input.companyUuid, code);
  if (existing) {
    throw new KpiCodeExistsError(input.companyUuid, code);
  }
  const kpi = await deps.repository.createKpi(input.tenantId, {
    companyUuid: input.companyUuid,
    code,
    name,
    formulaDescription,
    metricKey: input.metricKey,
    unit: input.unit,
    targetValue: input.targetValue ?? null,
    cadence: input.cadence,
    isActive: input.isActive ?? true,
  });
  const [financial, operational] = await Promise.all([
    deps.repository.getFinancialOverview(input.tenantId, input.companyUuid),
    deps.repository.getOperationalSnapshot(input.tenantId, input.companyUuid),
  ]);
  const actualValue = computeKpiMetricValue(kpi.metricKey, operational, financial);
  if (kpi.targetValue === null) {
    return { kpi, actualValue, variance: null, onTarget: null, calculatedAt: operational.generatedAt };
  }
  const actualNum = toNumber(actualValue);
  const targetNum = toNumber(kpi.targetValue);
  const isLowerBetter = kpi.metricKey === KpiMetricKey.OutstandingAr || kpi.metricKey === KpiMetricKey.OutstandingAp;
  const scale = kpi.unit === "COUNT" ? 0 : kpi.unit === "PERCENT" ? 2 : 4;
  return {
    kpi,
    actualValue,
    variance: formatDecimal(actualNum - targetNum, scale),
    onTarget: isLowerBetter ? actualNum <= targetNum : actualNum >= targetNum,
    calculatedAt: operational.generatedAt,
  };
}

export async function updateKpi(
  input: UpdateKpiInput,
  deps: ReportingServiceDeps,
): Promise<EnrichedKpiResult> {
  await requireReportingPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    REPORTING_PERMISSIONS.kpiManage,
  );
  const existing = await deps.repository.findKpiByUuid(input.tenantId, input.kpiUuid);
  if (!existing) {
    throw new KpiNotFoundError(input.kpiUuid);
  }
  if (input.name !== undefined && !input.name.trim()) {
    throw new ReportingValidationError("KPI name cannot be empty.");
  }
  if (input.formulaDescription !== undefined && !input.formulaDescription.trim()) {
    throw new ReportingValidationError("KPI formulaDescription cannot be empty (KPI-001).");
  }
  const kpi = await deps.repository.updateKpi(input.tenantId, input.kpiUuid, {
    name: input.name !== undefined ? input.name.trim() : undefined,
    formulaDescription:
      input.formulaDescription !== undefined ? input.formulaDescription.trim() : undefined,
    targetValue: input.targetValue,
    cadence: input.cadence,
    isActive: input.isActive,
  });
  const [financial, operational] = await Promise.all([
    deps.repository.getFinancialOverview(input.tenantId, kpi.companyUuid),
    deps.repository.getOperationalSnapshot(input.tenantId, kpi.companyUuid),
  ]);
  const actualValue = computeKpiMetricValue(kpi.metricKey, operational, financial);
  if (kpi.targetValue === null) {
    return { kpi, actualValue, variance: null, onTarget: null, calculatedAt: operational.generatedAt };
  }
  const actualNum = toNumber(actualValue);
  const targetNum = toNumber(kpi.targetValue);
  const isLowerBetter = kpi.metricKey === KpiMetricKey.OutstandingAr || kpi.metricKey === KpiMetricKey.OutstandingAp;
  const scale = kpi.unit === "COUNT" ? 0 : kpi.unit === "PERCENT" ? 2 : 4;
  return {
    kpi,
    actualValue,
    variance: formatDecimal(actualNum - targetNum, scale),
    onTarget: isLowerBetter ? actualNum <= targetNum : actualNum >= targetNum,
    calculatedAt: operational.generatedAt,
  };
}
