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

export interface FinancialDrillDownLinkDto {
  label: string;
  href: string;
  description: string;
}

export interface FinancialOverviewResponseDto {
  companyUuid: string;
  reportStatus: "PROVISIONAL_UNAUDITED" | "FINAL_CLOSED";
  statusReason: string;
  openFiscalPeriodsCount: number;
  closedFiscalPeriodsCount: number;
  postedJournalEntriesCount: number;
  totalPostedDebit: string;
  totalPostedCredit: string;
  isBalanced: boolean;
  multiCompanyEliminationStatus: "DEFERRED_PER_CH2_22";
  drillDownLinks: FinancialDrillDownLinkDto[];
  generatedAt: string;
}

export interface OperationalDrillDownLinkDto {
  domain: "SALES" | "PURCHASE" | "INVENTORY" | "BANKING" | "CRM" | "PAYROLL";
  label: string;
  href: string;
}

export interface OperationalReportResponseDto {
  companyUuid: string;
  freshness: "REAL_TIME";
  readOnlyNotice: string;
  sales: {
    openQuotations: number;
    openOrders: number;
    postedInvoicesCount: number;
    postedInvoicesTotal: string;
    outstandingAr: string;
    openReturns: number;
  };
  purchase: {
    pendingRequests: number;
    openOrders: number;
    postedBillsCount: number;
    postedBillsTotal: string;
    outstandingAp: string;
  };
  inventory: {
    activeProducts: number;
    warehouses: number;
    stockRecords: number;
    zeroStockRecords: number;
  };
  banking: {
    activeBankAccounts: number;
    issuedCheques: number;
    pendingPayments: number;
  };
  crm: {
    totalLeads: number;
    qualifiedLeads: number;
    convertedLeads: number;
    openOpportunities: number;
    pipelineValue: string;
    weightedForecast: string;
    crmCustomers: number;
  };
  payroll: {
    activeEmployees: number;
    unlockedAttendanceRecords: number;
    pendingLeaveRequests: number;
    latestRunGrossPay: string;
    latestRunNetPay: string;
  };
  drillDownLinks: OperationalDrillDownLinkDto[];
  generatedAt: string;
}

export interface ExecutiveWidgetResponseDto {
  widgetKey: string;
  title: string;
  freshness: "REAL_TIME";
  generatedAt: string;
  href: string;
  metrics: Record<string, string | number>;
}

export interface ExecutiveDashboardResponseDto {
  companyUuid: string;
  generatedAt: string;
  widgets: ExecutiveWidgetResponseDto[];
}

export interface DashboardResponseDto {
  uuid: string;
  companyUuid: string;
  name: string;
  description: string | null;
  roleName: string;
  isDefault: boolean;
  widgets: string[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateDashboardDto {
  companyUuid: string;
  name: string;
  description?: string | null;
  roleName: string;
  isDefault?: boolean;
  widgets: DashboardWidgetKey[];
}

export interface UpdateDashboardDto {
  name?: string;
  description?: string | null;
  roleName?: string;
  isDefault?: boolean;
  widgets?: DashboardWidgetKey[];
}

export interface KpiResponseDto {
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
  actualValue: string;
  variance: string | null;
  onTarget: boolean | null;
  calculatedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateKpiDto {
  companyUuid: string;
  code: string;
  name: string;
  formulaDescription: string;
  metricKey: KpiMetricKey;
  unit: KpiUnit;
  targetValue?: string | null;
  cadence?: KpiCadence;
  isActive?: boolean;
}

export interface UpdateKpiDto {
  name?: string;
  formulaDescription?: string;
  targetValue?: string | null;
  cadence?: KpiCadence;
  isActive?: boolean;
}
