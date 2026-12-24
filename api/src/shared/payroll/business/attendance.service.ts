import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { Attendance } from "../domain/entities/attendance.entity";
import { AttendanceStatus } from "../domain/enums/attendance-status.enum";
import { EmployeeStatus } from "../domain/enums/employee-status.enum";
import {
  AttendanceAlreadyExistsError,
  AttendanceLockedError,
  AttendanceNotFoundError,
  AttendanceValidationError,
  EmployeeNotFoundError,
} from "../domain/errors/payroll.errors";
import { IPayrollRepository, ListAttendanceFilter } from "../domain/interfaces/payroll-repository.interface";
import { ATTENDANCE_PERMISSIONS, requireAttendancePermission } from "./attendance-authorization";

const HOURS_SCALE = 2;
const UNSIGNED_DECIMAL = /^\d+(\.\d+)?$/;

export interface AttendanceServiceDeps {
  repository: IPayrollRepository;
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
}

function scaled(value: string, scale: number): bigint {
  const [whole, fraction = ""] = value.split(".");
  return BigInt(`${whole}${fraction.padEnd(scale, "0").slice(0, scale)}`);
}

function formatHours(value: bigint): string {
  const str = value.toString().padStart(HOURS_SCALE + 1, "0");
  return `${str.slice(0, -HOURS_SCALE)}.${str.slice(-HOURS_SCALE)}`;
}

function normalizeOptional(value: string | null | undefined): string | null {
  if (value === undefined || value === null) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function validateHours(value: string, label: string): string {
  if (!UNSIGNED_DECIMAL.test(value)) {
    throw new AttendanceValidationError(`${label} '${value}' must be a non-negative decimal.`);
  }
  return formatHours(scaled(value, HOURS_SCALE));
}

function validateClockRange(clockInAt: Date | null | undefined, clockOutAt: Date | null | undefined): void {
  if (clockInAt && clockOutAt && clockOutAt.getTime() < clockInAt.getTime()) {
    throw new AttendanceValidationError("clockOutAt cannot be earlier than clockInAt.");
  }
}

export async function createAttendance(
  input: {
    tenantId: bigint;
    userUuid: string;
    employeeUuid: string;
    attendanceDate: Date;
    status: AttendanceStatus;
    clockInAt?: Date | null;
    clockOutAt?: Date | null;
    regularHours?: string;
    overtimeHours?: string;
    notes?: string | null;
    createdBy?: bigint | null;
  },
  deps: AttendanceServiceDeps,
): Promise<Attendance> {
  await requireAttendancePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    ATTENDANCE_PERMISSIONS.create,
  );

  const employee = await deps.repository.findEmployeeByUuid(input.tenantId, input.employeeUuid);
  if (!employee) {
    throw new EmployeeNotFoundError(input.employeeUuid);
  }
  if (employee.status === EmployeeStatus.Terminated) {
    throw new AttendanceValidationError(`Cannot record attendance for Terminated Employee '${employee.uuid}'.`);
  }

  const existing = await deps.repository.findAttendanceByEmployeeDate(
    input.tenantId,
    employee.id,
    input.attendanceDate,
  );
  if (existing) {
    throw new AttendanceAlreadyExistsError(employee.uuid, isoDate(input.attendanceDate));
  }

  validateClockRange(input.clockInAt, input.clockOutAt);
  const regularHours = validateHours(input.regularHours ?? "0", "regularHours");
  const overtimeHours = validateHours(input.overtimeHours ?? "0", "overtimeHours");

  return deps.repository.createAttendance(input.tenantId, {
    companyUuid: employee.companyUuid,
    employeeId: employee.id,
    attendanceDate: input.attendanceDate,
    status: input.status,
    clockInAt: input.clockInAt ?? null,
    clockOutAt: input.clockOutAt ?? null,
    regularHours,
    overtimeHours,
    notes: normalizeOptional(input.notes),
    createdBy: input.createdBy ?? null,
  });
}

export async function getAttendance(
  input: { tenantId: bigint; userUuid: string; attendanceUuid: string },
  deps: AttendanceServiceDeps,
): Promise<Attendance> {
  await requireAttendancePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    ATTENDANCE_PERMISSIONS.view,
  );
  const record = await deps.repository.findAttendanceByUuid(input.tenantId, input.attendanceUuid);
  if (!record) {
    throw new AttendanceNotFoundError(input.attendanceUuid);
  }
  return record;
}

export async function listAttendancesByCompany(
  input: {
    tenantId: bigint;
    userUuid: string;
    companyUuid: string;
    employeeUuid?: string;
    fromDate?: Date;
    toDate?: Date;
  },
  deps: AttendanceServiceDeps,
): Promise<Attendance[]> {
  await requireAttendancePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    ATTENDANCE_PERMISSIONS.view,
  );

  const filter: ListAttendanceFilter = { fromDate: input.fromDate, toDate: input.toDate };
  if (input.employeeUuid) {
    const employee = await deps.repository.findEmployeeByUuid(input.tenantId, input.employeeUuid);
    if (!employee) {
      throw new EmployeeNotFoundError(input.employeeUuid);
    }
    filter.employeeId = employee.id;
  }

  return deps.repository.listAttendancesByCompany(input.tenantId, input.companyUuid, filter);
}

/** Updates an unlocked Attendance record; locked records are immutable (ATT-001). */
export async function updateAttendance(
  input: {
    tenantId: bigint;
    userUuid: string;
    attendanceUuid: string;
    status?: AttendanceStatus;
    clockInAt?: Date | null;
    clockOutAt?: Date | null;
    regularHours?: string;
    overtimeHours?: string;
    notes?: string | null;
    updatedBy?: bigint | null;
  },
  deps: AttendanceServiceDeps,
): Promise<Attendance> {
  await requireAttendancePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    ATTENDANCE_PERMISSIONS.edit,
  );

  const existing = await deps.repository.findAttendanceByUuid(input.tenantId, input.attendanceUuid);
  if (!existing) {
    throw new AttendanceNotFoundError(input.attendanceUuid);
  }
  if (existing.isLocked) {
    throw new AttendanceLockedError(existing.uuid);
  }

  const nextClockIn = input.clockInAt !== undefined ? input.clockInAt : existing.clockInAt;
  const nextClockOut = input.clockOutAt !== undefined ? input.clockOutAt : existing.clockOutAt;
  validateClockRange(nextClockIn, nextClockOut);

  return deps.repository.updateAttendance(input.tenantId, existing.uuid, {
    status: input.status,
    clockInAt: nextClockIn,
    clockOutAt: nextClockOut,
    regularHours: input.regularHours !== undefined ? validateHours(input.regularHours, "regularHours") : undefined,
    overtimeHours: input.overtimeHours !== undefined ? validateHours(input.overtimeHours, "overtimeHours") : undefined,
    notes: input.notes !== undefined ? normalizeOptional(input.notes) : undefined,
    updatedBy: input.updatedBy ?? null,
  });
}

/** Finalizes and locks one Attendance record for Payroll (ATT-001). */
export async function lockAttendance(
  input: { tenantId: bigint; userUuid: string; attendanceUuid: string; updatedBy?: bigint | null },
  deps: AttendanceServiceDeps,
): Promise<Attendance> {
  await requireAttendancePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    ATTENDANCE_PERMISSIONS.lock,
  );

  const existing = await deps.repository.findAttendanceByUuid(input.tenantId, input.attendanceUuid);
  if (!existing) {
    throw new AttendanceNotFoundError(input.attendanceUuid);
  }
  if (existing.isLocked) {
    throw new AttendanceLockedError(existing.uuid);
  }

  return deps.repository.updateAttendance(input.tenantId, existing.uuid, {
    isLocked: true,
    lockedAt: new Date(),
    updatedBy: input.updatedBy ?? null,
  });
}

/** Locks all unlocked Attendance rows in a company date range for Payroll period-close (ATT-001). */
export async function lockAttendancePeriod(
  input: {
    tenantId: bigint;
    userUuid: string;
    companyUuid: string;
    fromDate: Date;
    toDate: Date;
    updatedBy?: bigint | null;
  },
  deps: AttendanceServiceDeps,
): Promise<{ lockedCount: number }> {
  await requireAttendancePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    ATTENDANCE_PERMISSIONS.lock,
  );
  if (input.toDate.getTime() < input.fromDate.getTime()) {
    throw new AttendanceValidationError("toDate cannot be earlier than fromDate.");
  }

  const lockedCount = await deps.repository.lockAttendancesByPeriod(
    input.tenantId,
    input.companyUuid,
    input.fromDate,
    input.toDate,
    new Date(),
    input.updatedBy ?? null,
  );
  return { lockedCount };
}
