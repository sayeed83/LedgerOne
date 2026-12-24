import {
  FinancialOverviewSnapshot,
  KpiDefinition,
  OperationalReportSnapshot,
} from "../domain/entities/reporting.entities";
import { KpiCadence, KpiMetricKey, KpiUnit } from "../domain/enums/reporting.enums";

export interface FinancialDrillDownLink {
  label: string;
  href: string;
  description: string;
}

export interface FinancialOverviewResult extends FinancialOverviewSnapshot {
  isBalanced: boolean;
  multiCompanyEliminationStatus: "DEFERRED_PER_CH2_22";
  drillDownLinks: FinancialDrillDownLink[];
}

export interface OperationalDrillDownLink {
  domain: "SALES" | "PURCHASE" | "INVENTORY" | "BANKING" | "CRM" | "PAYROLL";
  label: string;
  href: string;
}

export interface OperationalReportResult extends OperationalReportSnapshot {
  readOnlyNotice: string;
  drillDownLinks: OperationalDrillDownLink[];
}

export interface ExecutiveWidgetResult {
  widgetKey: string;
  title: string;
  freshness: "REAL_TIME";
  generatedAt: Date;
  href: string;
  metrics: Record<string, string | number>;
}

export interface ExecutiveDashboardResult {
  companyUuid: string;
  generatedAt: Date;
  widgets: ExecutiveWidgetResult[];
}

export interface EnrichedKpiResult {
  kpi: KpiDefinition;
  actualValue: string;
  variance: string | null;
  onTarget: boolean | null;
  calculatedAt: Date;
}

export interface CreateDashboardInput {
  tenantId: bigint;
  userUuid: string;
  companyUuid: string;
  name: string;
  description?: string | null;
  roleName: string;
  isDefault?: boolean;
  widgets: string[];
}

export interface UpdateDashboardInput {
  tenantId: bigint;
  userUuid: string;
  dashboardUuid: string;
  name?: string;
  description?: string | null;
  roleName?: string;
  isDefault?: boolean;
  widgets?: string[];
}

export interface CreateKpiInput {
  tenantId: bigint;
  userUuid: string;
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

export interface UpdateKpiInput {
  tenantId: bigint;
  userUuid: string;
  kpiUuid: string;
  name?: string;
  formulaDescription?: string;
  targetValue?: string | null;
  cadence?: KpiCadence;
  isActive?: boolean;
}
