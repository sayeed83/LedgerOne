import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { Employee } from "../domain/entities/employee.entity";
import { EmployeeStatus } from "../domain/enums/employee-status.enum";
import {
  EmployeeCodeAlreadyExistsError,
  EmployeeImmutableError,
  EmployeeNotFoundError,
  EmployeeValidationError,
  InvalidEmployeeStatusTransitionError,
} from "../domain/errors/payroll.errors";
import { IPayrollRepository } from "../domain/interfaces/payroll-repository.interface";
import { EMPLOYEE_PERMISSIONS, requireEmployeePermission } from "./employee-authorization";

const MONEY_SCALE = 4;
const UNSIGNED_DECIMAL = /^\d+(\.\d+)?$/;

export interface EmployeeServiceDeps {
  repository: IPayrollRepository;
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
}

function normalizeOptional(value: string | null | undefined): string | null {
  if (value === undefined || value === null) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function scaled(value: string, scale: number): bigint {
  const [whole, fraction = ""] = value.split(".");
  return BigInt(`${whole}${fraction.padEnd(scale, "0").slice(0, scale)}`);
}

function formatMoney(value: bigint): string {
  const str = value.toString().padStart(MONEY_SCALE + 1, "0");
  return `${str.slice(0, -MONEY_SCALE)}.${str.slice(-MONEY_SCALE)}`;
}

export async function createEmployee(
  input: {
    tenantId: bigint;
    userUuid: string;
    companyUuid: string;
    departmentUuid: string;
    employeeCode: string;
    fullName: string;
    email?: string | null;
    phone?: string | null;
    designation?: string | null;
    hireDate: Date;
    linkedUserUuid?: string | null;
    notes?: string | null;
    createdBy?: bigint | null;
  },
  deps: EmployeeServiceDeps,
): Promise<Employee> {
  await requireEmployeePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    EMPLOYEE_PERMISSIONS.create,
  );

  const employeeCode = input.employeeCode.trim();
  const fullName = input.fullName.trim();
  if (!employeeCode) {
    throw new EmployeeValidationError("employeeCode is required.");
  }
  if (!fullName) {
    throw new EmployeeValidationError("Employee fullName is required (Ch.75.8).");
  }

  const existing = await deps.repository.findEmployeeByCode(input.tenantId, input.companyUuid, employeeCode);
  if (existing) {
    throw new EmployeeCodeAlreadyExistsError(input.companyUuid, employeeCode);
  }

  return deps.repository.createEmployee(input.tenantId, {
    companyUuid: input.companyUuid,
    departmentUuid: input.departmentUuid,
    userUuid: normalizeOptional(input.linkedUserUuid),
    employeeCode,
    fullName,
    email: normalizeOptional(input.email),
    phone: normalizeOptional(input.phone),
    designation: normalizeOptional(input.designation),
    hireDate: input.hireDate,
    notes: normalizeOptional(input.notes),
    createdBy: input.createdBy ?? null,
  });
}

export async function getEmployee(
  input: { tenantId: bigint; userUuid: string; employeeUuid: string },
  deps: EmployeeServiceDeps,
): Promise<Employee> {
  await requireEmployeePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    EMPLOYEE_PERMISSIONS.view,
  );
  const employee = await deps.repository.findEmployeeByUuid(input.tenantId, input.employeeUuid);
  if (!employee) {
    throw new EmployeeNotFoundError(input.employeeUuid);
  }
  return employee;
}

export async function listEmployeesByCompany(
  input: { tenantId: bigint; userUuid: string; companyUuid: string; status?: EmployeeStatus },
  deps: EmployeeServiceDeps,
): Promise<Employee[]> {
  await requireEmployeePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    EMPLOYEE_PERMISSIONS.view,
  );
  return deps.repository.listEmployeesByCompany(input.tenantId, input.companyUuid, input.status);
}

export async function updateEmployee(
  input: {
    tenantId: bigint;
    userUuid: string;
    employeeUuid: string;
    departmentUuid?: string;
    fullName?: string;
    email?: string | null;
    phone?: string | null;
    designation?: string | null;
    hireDate?: Date;
    notes?: string | null;
    updatedBy?: bigint | null;
  },
  deps: EmployeeServiceDeps,
): Promise<Employee> {
  await requireEmployeePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    EMPLOYEE_PERMISSIONS.edit,
  );

  const existing = await deps.repository.findEmployeeByUuid(input.tenantId, input.employeeUuid);
  if (!existing) {
    throw new EmployeeNotFoundError(input.employeeUuid);
  }
  if (existing.status === EmployeeStatus.Terminated) {
    throw new EmployeeImmutableError(existing.uuid, existing.status);
  }

  const nextFullName = input.fullName !== undefined ? input.fullName.trim() : existing.fullName;
  if (!nextFullName) {
    throw new EmployeeValidationError("Employee fullName cannot be empty (Ch.75.8).");
  }

  return deps.repository.updateEmployee(input.tenantId, existing.uuid, {
    departmentUuid: input.departmentUuid,
    fullName: nextFullName,
    email: input.email !== undefined ? normalizeOptional(input.email) : undefined,
    phone: input.phone !== undefined ? normalizeOptional(input.phone) : undefined,
    designation: input.designation !== undefined ? normalizeOptional(input.designation) : undefined,
    hireDate: input.hireDate,
    notes: input.notes !== undefined ? normalizeOptional(input.notes) : undefined,
    updatedBy: input.updatedBy ?? null,
  });
}

/**
 * Sets or updates Employee compensation under dedicated `APPROVE` permission
 * (`payroll.employee.manage_compensation`, Ch.75.13, EMP-002).
 */
export async function updateEmployeeCompensation(
  input: {
    tenantId: bigint;
    userUuid: string;
    employeeUuid: string;
    currencyUuid: string;
    baseSalary: string;
    allowancesTotal?: string;
    deductionsTotal?: string;
    compensationEffectiveDate: Date;
    updatedBy?: bigint | null;
  },
  deps: EmployeeServiceDeps,
): Promise<Employee> {
  await requireEmployeePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    EMPLOYEE_PERMISSIONS.manageCompensation,
  );

  const existing = await deps.repository.findEmployeeByUuid(input.tenantId, input.employeeUuid);
  if (!existing) {
    throw new EmployeeNotFoundError(input.employeeUuid);
  }
  if (existing.status === EmployeeStatus.Terminated) {
    throw new EmployeeImmutableError(existing.uuid, existing.status);
  }

  if (!UNSIGNED_DECIMAL.test(input.baseSalary) || scaled(input.baseSalary, MONEY_SCALE) <= 0n) {
    throw new EmployeeValidationError("baseSalary must be greater than zero (EMP-002).");
  }
  const allowances = input.allowancesTotal ?? "0";
  const deductions = input.deductionsTotal ?? "0";
  if (!UNSIGNED_DECIMAL.test(allowances)) {
    throw new EmployeeValidationError("allowancesTotal must be non-negative.");
  }
  if (!UNSIGNED_DECIMAL.test(deductions)) {
    throw new EmployeeValidationError("deductionsTotal must be non-negative.");
  }

  return deps.repository.updateEmployee(input.tenantId, existing.uuid, {
    currencyUuid: input.currencyUuid,
    baseSalary: formatMoney(scaled(input.baseSalary, MONEY_SCALE)),
    allowancesTotal: formatMoney(scaled(allowances, MONEY_SCALE)),
    deductionsTotal: formatMoney(scaled(deductions, MONEY_SCALE)),
    compensationEffectiveDate: input.compensationEffectiveDate,
    updatedBy: input.updatedBy ?? null,
  });
}

/** Explicit cross-reference between Employee and User identity (EMP-004). Never merged. */
export async function linkEmployeeUser(
  input: {
    tenantId: bigint;
    userUuid: string;
    employeeUuid: string;
    linkedUserUuid: string | null;
    updatedBy?: bigint | null;
  },
  deps: EmployeeServiceDeps,
): Promise<Employee> {
  await requireEmployeePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    EMPLOYEE_PERMISSIONS.edit,
  );

  const existing = await deps.repository.findEmployeeByUuid(input.tenantId, input.employeeUuid);
  if (!existing) {
    throw new EmployeeNotFoundError(input.employeeUuid);
  }
  if (existing.status === EmployeeStatus.Terminated) {
    throw new EmployeeImmutableError(existing.uuid, existing.status);
  }

  return deps.repository.updateEmployee(input.tenantId, existing.uuid, {
    userUuid: normalizeOptional(input.linkedUserUuid),
    updatedBy: input.updatedBy ?? null,
  });
}

/** `ON_PROBATION → ACTIVE` when probation is completed (Ch.75.5). */
export async function confirmEmployee(
  input: { tenantId: bigint; userUuid: string; employeeUuid: string; updatedBy?: bigint | null },
  deps: EmployeeServiceDeps,
): Promise<Employee> {
  await requireEmployeePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    EMPLOYEE_PERMISSIONS.edit,
  );
  const existing = await deps.repository.findEmployeeByUuid(input.tenantId, input.employeeUuid);
  if (!existing) throw new EmployeeNotFoundError(input.employeeUuid);
  if (existing.status !== EmployeeStatus.OnProbation) {
    throw new InvalidEmployeeStatusTransitionError(existing.status, EmployeeStatus.Active);
  }
  return deps.repository.updateEmployee(input.tenantId, existing.uuid, {
    status: EmployeeStatus.Active,
    updatedBy: input.updatedBy ?? null,
  });
}

/** `ACTIVE → ON_LEAVE` (Ch.75.5). */
export async function placeEmployeeOnLeave(
  input: { tenantId: bigint; userUuid: string; employeeUuid: string; updatedBy?: bigint | null },
  deps: EmployeeServiceDeps,
): Promise<Employee> {
  await requireEmployeePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    EMPLOYEE_PERMISSIONS.edit,
  );
  const existing = await deps.repository.findEmployeeByUuid(input.tenantId, input.employeeUuid);
  if (!existing) throw new EmployeeNotFoundError(input.employeeUuid);
  if (existing.status !== EmployeeStatus.Active) {
    throw new InvalidEmployeeStatusTransitionError(existing.status, EmployeeStatus.OnLeave);
  }
  return deps.repository.updateEmployee(input.tenantId, existing.uuid, {
    status: EmployeeStatus.OnLeave,
    updatedBy: input.updatedBy ?? null,
  });
}

/** `ON_LEAVE → ACTIVE` (Ch.75.5). */
export async function returnEmployeeFromLeave(
  input: { tenantId: bigint; userUuid: string; employeeUuid: string; updatedBy?: bigint | null },
  deps: EmployeeServiceDeps,
): Promise<Employee> {
  await requireEmployeePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    EMPLOYEE_PERMISSIONS.edit,
  );
  const existing = await deps.repository.findEmployeeByUuid(input.tenantId, input.employeeUuid);
  if (!existing) throw new EmployeeNotFoundError(input.employeeUuid);
  if (existing.status !== EmployeeStatus.OnLeave) {
    throw new InvalidEmployeeStatusTransitionError(existing.status, EmployeeStatus.Active);
  }
  return deps.repository.updateEmployee(input.tenantId, existing.uuid, {
    status: EmployeeStatus.Active,
    updatedBy: input.updatedBy ?? null,
  });
}

/** Marks Employee `TERMINATED` instead of deleting (EMP-003, Ch.75.5). */
export async function terminateEmployee(
  input: {
    tenantId: bigint;
    userUuid: string;
    employeeUuid: string;
    reason?: string | null;
    updatedBy?: bigint | null;
  },
  deps: EmployeeServiceDeps,
): Promise<Employee> {
  await requireEmployeePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    EMPLOYEE_PERMISSIONS.terminate,
  );
  const existing = await deps.repository.findEmployeeByUuid(input.tenantId, input.employeeUuid);
  if (!existing) throw new EmployeeNotFoundError(input.employeeUuid);
  if (existing.status === EmployeeStatus.Terminated) {
    throw new InvalidEmployeeStatusTransitionError(existing.status, EmployeeStatus.Terminated);
  }
  return deps.repository.updateEmployee(input.tenantId, existing.uuid, {
    status: EmployeeStatus.Terminated,
    terminatedAt: new Date(),
    terminationReason: normalizeOptional(input.reason),
    updatedBy: input.updatedBy ?? null,
  });
}
