import { KpiCadence, KpiMetricKey, KpiUnit } from "../enums/reporting.enums";

export class Dashboard {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly companyUuid: string,
    public readonly name: string,
    public readonly description: string | null,
    public readonly roleName: string,
    public readonly isDefault: boolean,
    public readonly widgets: string[],
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly createdBy: bigint | null,
    public readonly updatedBy: bigint | null,
    public readonly deletedAt: Date | null,
  ) {}
}

export interface CreateDashboardProps {
  companyUuid: string;
  name: string;
  description?: string | null;
  roleName: string;
  isDefault?: boolean;
  widgets: string[];
  createdBy?: bigint | null;
}

export interface UpdateDashboardProps {
  name?: string;
  description?: string | null;
  roleName?: string;
  isDefault?: boolean;
  widgets?: string[];
  updatedBy?: bigint | null;
}

export class KpiDefinition {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly companyUuid: string,
    public readonly code: string,
    public readonly name: string,
    public readonly formulaDescription: string,
    public readonly metricKey: KpiMetricKey,
    public readonly unit: KpiUnit,
    public readonly targetValue: string | null,
    public readonly cadence: KpiCadence,
    public readonly isActive: boolean,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly createdBy: bigint | null,
    public readonly updatedBy: bigint | null,
    public readonly deletedAt: Date | null,
  ) {}
}

export interface CreateKpiProps {
  companyUuid: string;
  code: string;
  name: string;
  formulaDescription: string;
  metricKey: KpiMetricKey;
  unit: KpiUnit;
  targetValue?: string | null;
  cadence?: KpiCadence;
  isActive?: boolean;
  createdBy?: bigint | null;
}

export interface UpdateKpiProps {
  name?: string;
  formulaDescription?: string;
  targetValue?: string | null;
  cadence?: KpiCadence;
  isActive?: boolean;
  updatedBy?: bigint | null;
}

export interface FinancialOverviewSnapshot {
  companyUuid: string;
  reportStatus: "PROVISIONAL_UNAUDITED" | "FINAL_CLOSED";
  statusReason: string;
  openFiscalPeriodsCount: number;
  closedFiscalPeriodsCount: number;
  postedJournalEntriesCount: number;
  totalPostedDebit: string;
  totalPostedCredit: string;
  generatedAt: Date;
}

export interface OperationalReportSnapshot {
  companyUuid: string;
  generatedAt: Date;
  freshness: "REAL_TIME";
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
}
