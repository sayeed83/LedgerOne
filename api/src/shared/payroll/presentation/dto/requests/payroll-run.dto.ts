import { z } from "zod";
import { PayrollRunStatus } from "../../../business/payroll-types";

const calendarDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD date")
  .transform((value) => new Date(`${value}T00:00:00.000Z`));

export const payrollRunUuidParamSchema = z.object({
  payrollRunUuid: z.string().uuid(),
});

export const payslipUuidParamSchema = z.object({
  payslipUuid: z.string().uuid(),
});

export const createSalaryStructureRequestSchema = z.object({
  employeeUuid: z.string().uuid(),
  currencyUuid: z.string().uuid(),
  baseSalary: z.string().min(1),
  allowancesTotal: z.string().min(1).optional(),
  incomeTaxRate: z.string().min(1).optional(),
  insuranceRate: z.string().min(1).optional(),
  otherDeductionsTotal: z.string().min(1).optional(),
  effectiveFrom: calendarDateSchema,
  effectiveTo: calendarDateSchema.nullable().optional(),
  notes: z.string().trim().max(255).nullable().optional(),
});

export const listSalaryStructuresQuerySchema = z.object({
  companyUuid: z.string().uuid(),
  employeeUuid: z.string().uuid().optional(),
});

export const createPayrollRunRequestSchema = z.object({
  companyUuid: z.string().uuid(),
  runNumber: z.string().trim().min(1).max(50),
  currencyUuid: z.string().uuid(),
  periodStart: calendarDateSchema,
  periodEnd: calendarDateSchema,
  postingDate: calendarDateSchema,
  isOffCycle: z.boolean().optional(),
  notes: z.string().nullable().optional(),
});

export const listPayrollRunsQuerySchema = z.object({
  companyUuid: z.string().uuid(),
  status: z.nativeEnum(PayrollRunStatus).optional(),
});

export const postPayrollRunRequestSchema = z.object({
  salaryExpenseAccountUuid: z.string().uuid(),
  payrollPayableAccountUuid: z.string().uuid(),
  statutoryPayableAccountUuid: z.string().uuid().nullable().optional(),
});

export const listPayslipsQuerySchema = z.object({
  companyUuid: z.string().uuid(),
  payrollRunUuid: z.string().uuid().optional(),
  employeeUuid: z.string().uuid().optional(),
});
