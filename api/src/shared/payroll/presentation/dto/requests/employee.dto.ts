import { z } from "zod";
import { EmployeeStatus } from "../../../business/payroll-types";

const calendarDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD date")
  .transform((value) => new Date(`${value}T00:00:00.000Z`));

export const employeeUuidParamSchema = z.object({
  employeeUuid: z.string().uuid(),
});

export const listEmployeesQuerySchema = z.object({
  companyUuid: z.string().uuid(),
  status: z.nativeEnum(EmployeeStatus).optional(),
});

export const createEmployeeRequestSchema = z.object({
  companyUuid: z.string().uuid(),
  departmentUuid: z.string().uuid(),
  employeeCode: z.string().trim().min(1).max(50),
  fullName: z.string().trim().min(1).max(150),
  email: z.string().trim().email().max(150).nullable().optional(),
  phone: z.string().trim().min(1).max(50).nullable().optional(),
  designation: z.string().trim().max(100).nullable().optional(),
  hireDate: calendarDateSchema,
  linkedUserUuid: z.string().uuid().nullable().optional(),
  notes: z.string().nullable().optional(),
});

export const updateEmployeeRequestSchema = z.object({
  departmentUuid: z.string().uuid().optional(),
  fullName: z.string().trim().min(1).max(150).optional(),
  email: z.string().trim().email().max(150).nullable().optional(),
  phone: z.string().trim().min(1).max(50).nullable().optional(),
  designation: z.string().trim().max(100).nullable().optional(),
  hireDate: calendarDateSchema.optional(),
  notes: z.string().nullable().optional(),
});

export const updateEmployeeCompensationRequestSchema = z.object({
  currencyUuid: z.string().uuid(),
  baseSalary: z.string().min(1),
  allowancesTotal: z.string().min(1).optional(),
  deductionsTotal: z.string().min(1).optional(),
  compensationEffectiveDate: calendarDateSchema,
});

export const linkEmployeeUserRequestSchema = z.object({
  linkedUserUuid: z.string().uuid().nullable(),
});

export const terminateEmployeeRequestSchema = z.object({
  reason: z.string().trim().max(255).nullable().optional(),
});
