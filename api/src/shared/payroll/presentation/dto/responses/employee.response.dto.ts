import { z } from "zod";
import { EmployeeStatus } from "../../../business/payroll-types";

export const employeeResponseSchema = z.object({
  uuid: z.string().uuid(),
  companyUuid: z.string().uuid(),
  departmentUuid: z.string().uuid(),
  userUuid: z.string().uuid().nullable(),
  employeeCode: z.string(),
  fullName: z.string(),
  email: z.string().nullable(),
  phone: z.string().nullable(),
  designation: z.string().nullable(),
  hireDate: z.string(),
  status: z.nativeEnum(EmployeeStatus),
  terminatedAt: z.date().nullable(),
  terminationReason: z.string().nullable(),
  currencyUuid: z.string().uuid().nullable(),
  baseSalary: z.string().nullable(),
  allowancesTotal: z.string(),
  deductionsTotal: z.string(),
  compensationEffectiveDate: z.string().nullable(),
  isCompensationDefined: z.boolean(),
  notes: z.string().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type EmployeeResponse = z.infer<typeof employeeResponseSchema>;

interface EmployeeLike {
  uuid: string;
  companyUuid: string;
  departmentUuid: string;
  userUuid: string | null;
  employeeCode: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  designation: string | null;
  hireDate: Date;
  status: EmployeeStatus;
  terminatedAt: Date | null;
  terminationReason: string | null;
  currencyUuid: string | null;
  baseSalary: string | null;
  allowancesTotal: string;
  deductionsTotal: string;
  compensationEffectiveDate: Date | null;
  isCompensationDefined: boolean;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const isoDate = (date: Date) => date.toISOString().slice(0, 10);

/** Omits internal `id`/`tenantId`/audit fields (PK-003). */
export function toEmployeeResponse(emp: EmployeeLike): EmployeeResponse {
  return {
    uuid: emp.uuid,
    companyUuid: emp.companyUuid,
    departmentUuid: emp.departmentUuid,
    userUuid: emp.userUuid,
    employeeCode: emp.employeeCode,
    fullName: emp.fullName,
    email: emp.email,
    phone: emp.phone,
    designation: emp.designation,
    hireDate: isoDate(emp.hireDate),
    status: emp.status,
    terminatedAt: emp.terminatedAt,
    terminationReason: emp.terminationReason,
    currencyUuid: emp.currencyUuid,
    baseSalary: emp.baseSalary,
    allowancesTotal: emp.allowancesTotal,
    deductionsTotal: emp.deductionsTotal,
    compensationEffectiveDate: emp.compensationEffectiveDate ? isoDate(emp.compensationEffectiveDate) : null,
    isCompensationDefined: emp.isCompensationDefined,
    notes: emp.notes,
    createdAt: emp.createdAt,
    updatedAt: emp.updatedAt,
  };
}
