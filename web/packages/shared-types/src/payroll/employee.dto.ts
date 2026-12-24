// Mirrors api/src/shared/payroll/presentation/dto/ for Chapter 75 — Employees (ADR-036).

export enum EmployeeStatus {
  OnProbation = "ON_PROBATION",
  Active = "ACTIVE",
  OnLeave = "ON_LEAVE",
  Terminated = "TERMINATED",
}

export interface EmployeeResponseDto {
  uuid: string;
  companyUuid: string;
  departmentUuid: string;
  userUuid: string | null;
  employeeCode: string;
  fullName: string;
  email: string | null;
  phone: string | null;
  designation: string | null;
  hireDate: string;
  status: EmployeeStatus;
  terminatedAt: string | null;
  terminationReason: string | null;
  currencyUuid: string | null;
  baseSalary: string | null;
  allowancesTotal: string;
  deductionsTotal: string;
  compensationEffectiveDate: string | null;
  isCompensationDefined: boolean;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateEmployeeDto {
  companyUuid: string;
  departmentUuid: string;
  employeeCode: string;
  fullName: string;
  email?: string | null;
  phone?: string | null;
  designation?: string | null;
  hireDate: string;
  linkedUserUuid?: string | null;
  notes?: string | null;
}

export interface UpdateEmployeeDto {
  departmentUuid?: string;
  fullName?: string;
  email?: string | null;
  phone?: string | null;
  designation?: string | null;
  hireDate?: string;
  notes?: string | null;
}

export interface UpdateEmployeeCompensationDto {
  currencyUuid: string;
  baseSalary: string;
  allowancesTotal?: string;
  deductionsTotal?: string;
  compensationEffectiveDate: string;
}

export interface LinkEmployeeUserDto {
  linkedUserUuid: string | null;
}

export interface TerminateEmployeeDto {
  reason?: string | null;
}
