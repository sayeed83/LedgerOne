export enum KpiMetricKey {
  NetRevenue = "NET_REVENUE",
  OutstandingAr = "OUTSTANDING_AR",
  OutstandingAp = "OUTSTANDING_AP",
  WeightedPipeline = "WEIGHTED_PIPELINE",
  OpenOpportunityCount = "OPEN_OPPORTUNITY_COUNT",
  ActiveEmployees = "ACTIVE_EMPLOYEES",
  PayrollGrossCost = "PAYROLL_GROSS_COST",
  LeadConversionRate = "LEAD_CONVERSION_RATE",
  GrossMarginPercent = "GROSS_MARGIN_PERCENT",
}

export enum KpiUnit {
  Currency = "CURRENCY",
  Percent = "PERCENT",
  Count = "COUNT",
  Days = "DAYS",
}

export enum KpiCadence {
  RealTime = "REAL_TIME",
  Daily = "DAILY",
  Monthly = "MONTHLY",
  Quarterly = "QUARTERLY",
}

export const DASHBOARD_WIDGET_KEYS = [
  "FINANCIAL_OVERVIEW",
  "SALES_SUMMARY",
  "PURCHASE_SUMMARY",
  "INVENTORY_SUMMARY",
  "BANKING_SUMMARY",
  "CRM_PIPELINE",
  "PAYROLL_SUMMARY",
  "KPI_TRACKER",
] as const;

export type DashboardWidgetKey = (typeof DASHBOARD_WIDGET_KEYS)[number];
