import {
  EnrichedKpiResult,
  ExecutiveDashboardResult,
  FinancialOverviewResult,
  OperationalReportResult,
} from "../../../business/reporting-types";
import { Dashboard } from "../../../domain/entities/reporting.entities";

export function toDashboardResponse(dashboard: Dashboard) {
  return {
    uuid: dashboard.uuid,
    companyUuid: dashboard.companyUuid,
    name: dashboard.name,
    description: dashboard.description,
    roleName: dashboard.roleName,
    isDefault: dashboard.isDefault,
    widgets: dashboard.widgets,
    createdAt: dashboard.createdAt.toISOString(),
    updatedAt: dashboard.updatedAt.toISOString(),
  };
}

export function toKpiResponse(item: EnrichedKpiResult) {
  const { kpi } = item;
  return {
    uuid: kpi.uuid,
    companyUuid: kpi.companyUuid,
    code: kpi.code,
    name: kpi.name,
    formulaDescription: kpi.formulaDescription,
    metricKey: kpi.metricKey,
    unit: kpi.unit,
    targetValue: kpi.targetValue,
    cadence: kpi.cadence,
    isActive: kpi.isActive,
    actualValue: item.actualValue,
    variance: item.variance,
    onTarget: item.onTarget,
    calculatedAt: item.calculatedAt.toISOString(),
    createdAt: kpi.createdAt.toISOString(),
    updatedAt: kpi.updatedAt.toISOString(),
  };
}

export function toFinancialOverviewResponse(result: FinancialOverviewResult) {
  return {
    companyUuid: result.companyUuid,
    reportStatus: result.reportStatus,
    statusReason: result.statusReason,
    openFiscalPeriodsCount: result.openFiscalPeriodsCount,
    closedFiscalPeriodsCount: result.closedFiscalPeriodsCount,
    postedJournalEntriesCount: result.postedJournalEntriesCount,
    totalPostedDebit: result.totalPostedDebit,
    totalPostedCredit: result.totalPostedCredit,
    isBalanced: result.isBalanced,
    multiCompanyEliminationStatus: result.multiCompanyEliminationStatus,
    drillDownLinks: result.drillDownLinks,
    generatedAt: result.generatedAt.toISOString(),
  };
}

export function toOperationalReportResponse(result: OperationalReportResult) {
  return {
    companyUuid: result.companyUuid,
    freshness: result.freshness,
    readOnlyNotice: result.readOnlyNotice,
    sales: result.sales,
    purchase: result.purchase,
    inventory: result.inventory,
    banking: result.banking,
    crm: result.crm,
    payroll: result.payroll,
    drillDownLinks: result.drillDownLinks,
    generatedAt: result.generatedAt.toISOString(),
  };
}

export function toExecutiveDashboardResponse(result: ExecutiveDashboardResult) {
  return {
    companyUuid: result.companyUuid,
    generatedAt: result.generatedAt.toISOString(),
    widgets: result.widgets.map((widget) => ({
      widgetKey: widget.widgetKey,
      title: widget.title,
      freshness: widget.freshness,
      generatedAt: widget.generatedAt.toISOString(),
      href: widget.href,
      metrics: widget.metrics,
    })),
  };
}
