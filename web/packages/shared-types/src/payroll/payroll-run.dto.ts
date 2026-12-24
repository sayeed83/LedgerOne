// Mirrors api/src/shared/payroll/presentation/dto/ for Chapters 78–80 (ADR-039).

export enum PayrollRunStatus {
  Initiated = "INITIATED",
  Calculated = "CALCULATED",
  Reviewed = "REVIEWED",
  Approved = "APPROVED",
  Posted = "POSTED",
  Disbursed = "DISBURSED",
}

export interface SalaryStructureResponseDto {
  uuid: string;
  companyUuid: string;
  employeeUuid: string | null;
  currencyUuid: string;
  baseSalary: string;
  allowancesTotal: string;
  incomeTaxRate: string;
  insuranceRate: string;
  otherDeductionsTotal: string;
  effectiveFrom: string;
  effectiveTo: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateSalaryStructureDto {
  employeeUuid: string;
  currencyUuid: string;
  baseSalary: string;
  allowancesTotal?: string;
  incomeTaxRate?: string;
  insuranceRate?: string;
  otherDeductionsTotal?: string;
  effectiveFrom: string;
  effectiveTo?: string | null;
  notes?: string | null;
}

export interface PayrollRunResponseDto {
  uuid: string;
  companyUuid: string;
  runNumber: string;
  currencyUuid: string;
  periodStart: string;
  periodEnd: string;
  postingDate: string;
  isOffCycle: boolean;
  status: PayrollRunStatus;
  totalGrossPay: string;
  totalDeductions: string;
  totalNetPay: string;
  initiatedByUserUuid: string;
  approvedByUserUuid: string | null;
  approvedAt: string | null;
  journalEntryUuid: string | null;
  disbursedAt: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreatePayrollRunDto {
  companyUuid: string;
  runNumber: string;
  currencyUuid: string;
  periodStart: string;
  periodEnd: string;
  postingDate: string;
  isOffCycle?: boolean;
  notes?: string | null;
}

export interface PostPayrollRunDto {
  salaryExpenseAccountUuid: string;
  payrollPayableAccountUuid: string;
  statutoryPayableAccountUuid?: string | null;
}

export interface PayslipResponseDto {
  uuid: string;
  companyUuid: string;
  payrollRunUuid: string | null;
  employeeUuid: string | null;
  periodStart: string;
  periodEnd: string;
  currencyUuid: string;
  basePay: string;
  allowancesAmount: string;
  grossPay: string;
  incomeTaxAmount: string;
  insuranceAmount: string;
  otherDeductionsAmount: string;
  unpaidLeaveDeduction: string;
  totalDeductions: string;
  netPay: string;
  issuedAt: string | null;
  adjustmentOfPayslipUuid: string | null;
  createdAt: string;
  updatedAt: string;
}
