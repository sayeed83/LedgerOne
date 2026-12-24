import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { SalaryStructure } from "../domain/entities/salary-structure.entity";
import {
  EmployeeNotFoundError,
  SalaryOverlapError,
  SalaryValidationError,
} from "../domain/errors/payroll.errors";
import { IPayrollRepository } from "../domain/interfaces/payroll-repository.interface";
import { PAYROLL_RUN_PERMISSIONS, requirePayrollRunPermission } from "./payroll-run-authorization";

const MONEY_SCALE = 4;
const RATE_SCALE = 4;
const UNSIGNED_DECIMAL = /^\d+(\.\d+)?$/;

export interface SalaryServiceDeps {
  repository: IPayrollRepository;
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
}

function scaled(value: string, scale: number): bigint {
  const [whole, fraction = ""] = value.split(".");
  return BigInt(`${whole}${fraction.padEnd(scale, "0").slice(0, scale)}`);
}

function formatScaled(value: bigint, scale: number): string {
  const str = value.toString().padStart(scale + 1, "0");
  return `${str.slice(0, -scale)}.${str.slice(-scale)}`;
}

function normalizeOptional(value: string | null | undefined): string | null {
  if (value === undefined || value === null) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

/**
 * Creates a versioned Salary Structure with non-overlapping effective date
 * validation (`SAL-001`) — never mutates past Posted Payroll runs (`SAL-003`).
 */
export async function createSalaryStructure(
  input: {
    tenantId: bigint;
    userUuid: string;
    employeeUuid: string;
    currencyUuid: string;
    baseSalary: string;
    allowancesTotal?: string;
    incomeTaxRate?: string;
    insuranceRate?: string;
    otherDeductionsTotal?: string;
    effectiveFrom: Date;
    effectiveTo?: Date | null;
    notes?: string | null;
    createdBy?: bigint | null;
  },
  deps: SalaryServiceDeps,
): Promise<SalaryStructure> {
  await requirePayrollRunPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PAYROLL_RUN_PERMISSIONS.salaryManage,
  );

  const employee = await deps.repository.findEmployeeByUuid(input.tenantId, input.employeeUuid);
  if (!employee) {
    throw new EmployeeNotFoundError(input.employeeUuid);
  }
  if (!UNSIGNED_DECIMAL.test(input.baseSalary) || scaled(input.baseSalary, MONEY_SCALE) <= 0n) {
    throw new SalaryValidationError("baseSalary must be greater than zero (Ch.79.8).");
  }
  const allowances = input.allowancesTotal ?? "0";
  const taxRate = input.incomeTaxRate ?? "0";
  const insuranceRate = input.insuranceRate ?? "0";
  const otherDed = input.otherDeductionsTotal ?? "0";
  if (!UNSIGNED_DECIMAL.test(allowances) || !UNSIGNED_DECIMAL.test(otherDed)) {
    throw new SalaryValidationError("Allowances and deductions must be non-negative.");
  }
  if (!UNSIGNED_DECIMAL.test(taxRate) || !UNSIGNED_DECIMAL.test(insuranceRate)) {
    throw new SalaryValidationError("Tax and insurance rates must be non-negative.");
  }
  const effectiveTo = input.effectiveTo ?? null;
  if (effectiveTo && effectiveTo.getTime() < input.effectiveFrom.getTime()) {
    throw new SalaryValidationError("effectiveTo cannot be earlier than effectiveFrom.");
  }

  const overlap = await deps.repository.findOverlappingSalaryStructure(
    input.tenantId,
    employee.id,
    input.effectiveFrom,
    effectiveTo,
  );
  if (overlap) {
    throw new SalaryOverlapError(employee.uuid);
  }

  return deps.repository.createSalaryStructure(input.tenantId, {
    companyUuid: employee.companyUuid,
    employeeId: employee.id,
    currencyUuid: input.currencyUuid,
    baseSalary: formatScaled(scaled(input.baseSalary, MONEY_SCALE), MONEY_SCALE),
    allowancesTotal: formatScaled(scaled(allowances, MONEY_SCALE), MONEY_SCALE),
    incomeTaxRate: formatScaled(scaled(taxRate, RATE_SCALE), RATE_SCALE),
    insuranceRate: formatScaled(scaled(insuranceRate, RATE_SCALE), RATE_SCALE),
    otherDeductionsTotal: formatScaled(scaled(otherDed, MONEY_SCALE), MONEY_SCALE),
    effectiveFrom: input.effectiveFrom,
    effectiveTo,
    notes: normalizeOptional(input.notes),
    createdBy: input.createdBy ?? null,
  });
}

export async function listSalaryStructuresByCompany(
  input: { tenantId: bigint; userUuid: string; companyUuid: string; employeeUuid?: string },
  deps: SalaryServiceDeps,
): Promise<SalaryStructure[]> {
  await requirePayrollRunPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PAYROLL_RUN_PERMISSIONS.salaryView,
  );
  let employeeId: bigint | undefined;
  if (input.employeeUuid) {
    const employee = await deps.repository.findEmployeeByUuid(input.tenantId, input.employeeUuid);
    if (!employee) {
      throw new EmployeeNotFoundError(input.employeeUuid);
    }
    employeeId = employee.id;
  }
  return deps.repository.listSalaryStructuresByCompany(input.tenantId, input.companyUuid, employeeId);
}
