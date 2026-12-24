import { z } from "zod";
import { PayrollRunStatus } from "../../../business/payroll-types";

const isoDate = (date: Date) => date.toISOString().slice(0, 10);

export const salaryStructureResponseSchema = z.object({
  uuid: z.string().uuid(),
  companyUuid: z.string().uuid(),
  employeeUuid: z.string().uuid().nullable(),
  currencyUuid: z.string().uuid(),
  baseSalary: z.string(),
  allowancesTotal: z.string(),
  incomeTaxRate: z.string(),
  insuranceRate: z.string(),
  otherDeductionsTotal: z.string(),
  effectiveFrom: z.string(),
  effectiveTo: z.string().nullable(),
  notes: z.string().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const payrollRunResponseSchema = z.object({
  uuid: z.string().uuid(),
  companyUuid: z.string().uuid(),
  runNumber: z.string(),
  currencyUuid: z.string().uuid(),
  periodStart: z.string(),
  periodEnd: z.string(),
  postingDate: z.string(),
  isOffCycle: z.boolean(),
  status: z.nativeEnum(PayrollRunStatus),
  totalGrossPay: z.string(),
  totalDeductions: z.string(),
  totalNetPay: z.string(),
  initiatedByUserUuid: z.string().uuid(),
  approvedByUserUuid: z.string().uuid().nullable(),
  approvedAt: z.date().nullable(),
  journalEntryUuid: z.string().uuid().nullable(),
  disbursedAt: z.date().nullable(),
  notes: z.string().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const payslipResponseSchema = z.object({
  uuid: z.string().uuid(),
  companyUuid: z.string().uuid(),
  payrollRunUuid: z.string().uuid().nullable(),
  employeeUuid: z.string().uuid().nullable(),
  periodStart: z.string(),
  periodEnd: z.string(),
  currencyUuid: z.string().uuid(),
  basePay: z.string(),
  allowancesAmount: z.string(),
  grossPay: z.string(),
  incomeTaxAmount: z.string(),
  insuranceAmount: z.string(),
  otherDeductionsAmount: z.string(),
  unpaidLeaveDeduction: z.string(),
  totalDeductions: z.string(),
  netPay: z.string(),
  issuedAt: z.date().nullable(),
  adjustmentOfPayslipUuid: z.string().uuid().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type SalaryStructureResponse = z.infer<typeof salaryStructureResponseSchema>;
export type PayrollRunResponse = z.infer<typeof payrollRunResponseSchema>;
export type PayslipResponse = z.infer<typeof payslipResponseSchema>;

export function toSalaryStructureResponse(s: {
  uuid: string;
  companyUuid: string;
  employeeUuid?: string;
  currencyUuid: string;
  baseSalary: string;
  allowancesTotal: string;
  incomeTaxRate: string;
  insuranceRate: string;
  otherDeductionsTotal: string;
  effectiveFrom: Date;
  effectiveTo: Date | null;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}): SalaryStructureResponse {
  return {
    uuid: s.uuid,
    companyUuid: s.companyUuid,
    employeeUuid: s.employeeUuid ?? null,
    currencyUuid: s.currencyUuid,
    baseSalary: s.baseSalary,
    allowancesTotal: s.allowancesTotal,
    incomeTaxRate: s.incomeTaxRate,
    insuranceRate: s.insuranceRate,
    otherDeductionsTotal: s.otherDeductionsTotal,
    effectiveFrom: isoDate(s.effectiveFrom),
    effectiveTo: s.effectiveTo ? isoDate(s.effectiveTo) : null,
    notes: s.notes,
    createdAt: s.createdAt,
    updatedAt: s.updatedAt,
  };
}

export function toPayrollRunResponse(r: {
  uuid: string;
  companyUuid: string;
  runNumber: string;
  currencyUuid: string;
  periodStart: Date;
  periodEnd: Date;
  postingDate: Date;
  isOffCycle: boolean;
  status: PayrollRunStatus;
  totalGrossPay: string;
  totalDeductions: string;
  totalNetPay: string;
  initiatedByUserUuid: string;
  approvedByUserUuid: string | null;
  approvedAt: Date | null;
  journalEntryUuid: string | null;
  disbursedAt: Date | null;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}): PayrollRunResponse {
  return {
    uuid: r.uuid,
    companyUuid: r.companyUuid,
    runNumber: r.runNumber,
    currencyUuid: r.currencyUuid,
    periodStart: isoDate(r.periodStart),
    periodEnd: isoDate(r.periodEnd),
    postingDate: isoDate(r.postingDate),
    isOffCycle: r.isOffCycle,
    status: r.status,
    totalGrossPay: r.totalGrossPay,
    totalDeductions: r.totalDeductions,
    totalNetPay: r.totalNetPay,
    initiatedByUserUuid: r.initiatedByUserUuid,
    approvedByUserUuid: r.approvedByUserUuid,
    approvedAt: r.approvedAt,
    journalEntryUuid: r.journalEntryUuid,
    disbursedAt: r.disbursedAt,
    notes: r.notes,
    createdAt: r.createdAt,
    updatedAt: r.updatedAt,
  };
}

export function toPayslipResponse(p: {
  uuid: string;
  companyUuid: string;
  payrollRunUuid?: string;
  employeeUuid?: string;
  periodStart: Date;
  periodEnd: Date;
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
  issuedAt: Date | null;
  adjustmentOfPayslipUuid: string | null;
  createdAt: Date;
  updatedAt: Date;
}): PayslipResponse {
  return {
    uuid: p.uuid,
    companyUuid: p.companyUuid,
    payrollRunUuid: p.payrollRunUuid ?? null,
    employeeUuid: p.employeeUuid ?? null,
    periodStart: isoDate(p.periodStart),
    periodEnd: isoDate(p.periodEnd),
    currencyUuid: p.currencyUuid,
    basePay: p.basePay,
    allowancesAmount: p.allowancesAmount,
    grossPay: p.grossPay,
    incomeTaxAmount: p.incomeTaxAmount,
    insuranceAmount: p.insuranceAmount,
    otherDeductionsAmount: p.otherDeductionsAmount,
    unpaidLeaveDeduction: p.unpaidLeaveDeduction,
    totalDeductions: p.totalDeductions,
    netPay: p.netPay,
    issuedAt: p.issuedAt,
    adjustmentOfPayslipUuid: p.adjustmentOfPayslipUuid,
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
  };
}
