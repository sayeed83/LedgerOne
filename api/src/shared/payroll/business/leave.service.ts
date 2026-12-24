import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { LeaveBalance } from "../domain/entities/leave-balance.entity";
import { LeaveRequest } from "../domain/entities/leave-request.entity";
import { AttendanceStatus } from "../domain/enums/attendance-status.enum";
import { EmployeeStatus } from "../domain/enums/employee-status.enum";
import { LeaveStatus } from "../domain/enums/leave-status.enum";
import { LEAVE_TYPE_POLICY, LeaveType } from "../domain/enums/leave-type.enum";
import {
  AttendanceLockedError,
  EmployeeNotFoundError,
  InvalidLeaveStatusTransitionError,
  LeaveInsufficientBalanceError,
  LeaveOverlapError,
  LeaveRequestNotFoundError,
  LeaveSelfApprovalError,
  LeaveValidationError,
} from "../domain/errors/payroll.errors";
import { IPayrollRepository, ListLeaveRequestFilter } from "../domain/interfaces/payroll-repository.interface";
import { ITransactionRunner } from "../domain/interfaces/transaction-runner.interface";
import { LEAVE_PERMISSIONS, requireLeavePermission } from "./leave-authorization";

const DAYS_SCALE = 2;
const UNSIGNED_DECIMAL = /^\d+(\.\d+)?$/;

export interface LeaveServiceDeps {
  repository: IPayrollRepository;
  transactionRunner: ITransactionRunner;
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
}

function scaled(value: string, scale: number): bigint {
  const [whole, fraction = ""] = value.split(".");
  return BigInt(`${whole}${fraction.padEnd(scale, "0").slice(0, scale)}`);
}

function formatDays(value: bigint): string {
  const str = value.toString().padStart(DAYS_SCALE + 1, "0");
  return `${str.slice(0, -DAYS_SCALE)}.${str.slice(-DAYS_SCALE)}`;
}

function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function normalizeOptional(value: string | null | undefined): string | null {
  if (value === undefined || value === null) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function enumerateUtcDays(startDate: Date, endDate: Date): Date[] {
  const days: Date[] = [];
  const cursor = new Date(Date.UTC(startDate.getUTCFullYear(), startDate.getUTCMonth(), startDate.getUTCDate()));
  const endUtc = Date.UTC(endDate.getUTCFullYear(), endDate.getUTCMonth(), endDate.getUTCDate());
  while (cursor.getTime() <= endUtc) {
    days.push(new Date(cursor.getTime()));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return days;
}

export async function setLeaveBalance(
  input: {
    tenantId: bigint;
    userUuid: string;
    employeeUuid: string;
    leaveType: LeaveType;
    year: number;
    accruedDays: string;
    actorId?: bigint | null;
  },
  deps: LeaveServiceDeps,
): Promise<LeaveBalance> {
  await requireLeavePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    LEAVE_PERMISSIONS.manageBalance,
  );

  const employee = await deps.repository.findEmployeeByUuid(input.tenantId, input.employeeUuid);
  if (!employee) {
    throw new EmployeeNotFoundError(input.employeeUuid);
  }
  if (!UNSIGNED_DECIMAL.test(input.accruedDays)) {
    throw new LeaveValidationError(`accruedDays '${input.accruedDays}' must be non-negative.`);
  }
  if (!Number.isInteger(input.year) || input.year < 2000 || input.year > 2100) {
    throw new LeaveValidationError("year must be a valid calendar year.");
  }

  return deps.repository.upsertLeaveBalance(input.tenantId, {
    companyUuid: employee.companyUuid,
    employeeId: employee.id,
    leaveType: input.leaveType,
    year: input.year,
    accruedDays: formatDays(scaled(input.accruedDays, DAYS_SCALE)),
    actorId: input.actorId ?? null,
  });
}

export async function listLeaveBalancesByCompany(
  input: { tenantId: bigint; userUuid: string; companyUuid: string; year?: number; employeeUuid?: string },
  deps: LeaveServiceDeps,
): Promise<LeaveBalance[]> {
  await requireLeavePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    LEAVE_PERMISSIONS.view,
  );
  let employeeId: bigint | undefined;
  if (input.employeeUuid) {
    const employee = await deps.repository.findEmployeeByUuid(input.tenantId, input.employeeUuid);
    if (!employee) {
      throw new EmployeeNotFoundError(input.employeeUuid);
    }
    employeeId = employee.id;
  }
  return deps.repository.listLeaveBalancesByCompany(input.tenantId, input.companyUuid, input.year, employeeId);
}

/**
 * Submits a Leave request with fixed paid/unpaid classification per `leaveType`
 * (`LEV-003`) and overlap validation against existing Approved/Taken Leave (Ch.77.8).
 */
export async function createLeaveRequest(
  input: {
    tenantId: bigint;
    userUuid: string;
    employeeUuid: string;
    leaveType: LeaveType;
    startDate: Date;
    endDate: Date;
    reason?: string | null;
    createdBy?: bigint | null;
  },
  deps: LeaveServiceDeps,
): Promise<LeaveRequest> {
  await requireLeavePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    LEAVE_PERMISSIONS.request,
  );

  const employee = await deps.repository.findEmployeeByUuid(input.tenantId, input.employeeUuid);
  if (!employee) {
    throw new EmployeeNotFoundError(input.employeeUuid);
  }
  if (employee.status === EmployeeStatus.Terminated) {
    throw new LeaveValidationError(`Cannot request Leave for Terminated Employee '${employee.uuid}'.`);
  }
  if (input.endDate.getTime() < input.startDate.getTime()) {
    throw new LeaveValidationError("endDate cannot be earlier than startDate.");
  }

  const overlap = await deps.repository.findOverlappingApprovedLeave(
    input.tenantId,
    employee.id,
    input.startDate,
    input.endDate,
  );
  if (overlap) {
    throw new LeaveOverlapError(employee.uuid, isoDate(input.startDate), isoDate(input.endDate));
  }

  const daysCount = enumerateUtcDays(input.startDate, input.endDate).length;
  const policy = LEAVE_TYPE_POLICY[input.leaveType];

  return deps.repository.createLeaveRequest(input.tenantId, {
    companyUuid: employee.companyUuid,
    employeeId: employee.id,
    leaveType: input.leaveType,
    isPaid: policy.isPaid,
    startDate: input.startDate,
    endDate: input.endDate,
    daysRequested: formatDays(BigInt(daysCount) * 10n ** BigInt(DAYS_SCALE)),
    requestedByUserUuid: input.userUuid,
    reason: normalizeOptional(input.reason),
    createdBy: input.createdBy ?? null,
  });
}

export async function getLeaveRequest(
  input: { tenantId: bigint; userUuid: string; leaveRequestUuid: string },
  deps: LeaveServiceDeps,
): Promise<LeaveRequest> {
  await requireLeavePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    LEAVE_PERMISSIONS.view,
  );
  const req = await deps.repository.findLeaveRequestByUuid(input.tenantId, input.leaveRequestUuid);
  if (!req) {
    throw new LeaveRequestNotFoundError(input.leaveRequestUuid);
  }
  return req;
}

export async function listLeaveRequestsByCompany(
  input: {
    tenantId: bigint;
    userUuid: string;
    companyUuid: string;
    employeeUuid?: string;
    status?: LeaveStatus;
  },
  deps: LeaveServiceDeps,
): Promise<LeaveRequest[]> {
  await requireLeavePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    LEAVE_PERMISSIONS.view,
  );
  const filter: ListLeaveRequestFilter = { status: input.status };
  if (input.employeeUuid) {
    const employee = await deps.repository.findEmployeeByUuid(input.tenantId, input.employeeUuid);
    if (!employee) {
      throw new EmployeeNotFoundError(input.employeeUuid);
    }
    filter.employeeId = employee.id;
  }
  return deps.repository.listLeaveRequestsByCompany(input.tenantId, input.companyUuid, filter);
}

/**
 * Approves a Leave request atomically (`LEV-001`, `LEV-002`, `APR-002`, Example 77.11):
 * 1. Prevents self-approval (Ch.77.18, APR-002).
 * 2. Re-checks overlap with Approved/Taken Leave (Ch.77.8).
 * 3. Validates and deducts LeaveBalance for balance-tracked types (LEV-001).
 * 4. Updates or creates Attendance rows across `[startDate, endDate]` as
 *    `ON_LEAVE_PAID` or `ON_LEAVE_UNPAID`, failing if any day is locked (ATT-001).
 */
export async function approveLeaveRequest(
  input: { tenantId: bigint; userUuid: string; leaveRequestUuid: string; updatedBy?: bigint | null },
  deps: LeaveServiceDeps,
): Promise<LeaveRequest> {
  await requireLeavePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    LEAVE_PERMISSIONS.approve,
  );

  const leave = await deps.repository.findLeaveRequestByUuid(input.tenantId, input.leaveRequestUuid);
  if (!leave) {
    throw new LeaveRequestNotFoundError(input.leaveRequestUuid);
  }
  if (leave.status !== LeaveStatus.Requested) {
    throw new InvalidLeaveStatusTransitionError(leave.status, LeaveStatus.Approved);
  }

  const employee = await deps.repository.findEmployeeById(input.tenantId, leave.employeeId);
  if (!employee) {
    throw new EmployeeNotFoundError(leave.employeeId.toString());
  }

  // Ch.77.18 / APR-002: Employee cannot approve their own Leave request.
  if (input.userUuid === leave.requestedByUserUuid || (employee.userUuid && input.userUuid === employee.userUuid)) {
    throw new LeaveSelfApprovalError(leave.uuid);
  }

  const overlap = await deps.repository.findOverlappingApprovedLeave(
    input.tenantId,
    leave.employeeId,
    leave.startDate,
    leave.endDate,
    leave.uuid,
  );
  if (overlap) {
    throw new LeaveOverlapError(employee.uuid, isoDate(leave.startDate), isoDate(leave.endDate));
  }

  const policy = LEAVE_TYPE_POLICY[leave.leaveType];
  const leaveYear = leave.startDate.getUTCFullYear();
  const requestedScaled = scaled(leave.daysRequested, DAYS_SCALE);
  const attendanceStatus = leave.isPaid ? AttendanceStatus.OnLeavePaid : AttendanceStatus.OnLeaveUnpaid;
  const days = enumerateUtcDays(leave.startDate, leave.endDate);

  return deps.transactionRunner.run(async (tx) => {
    if (policy.requiresBalance) {
      const balance = await deps.repository.findLeaveBalance(
        input.tenantId,
        leave.employeeId,
        leave.leaveType,
        leaveYear,
        tx,
      );
      const remainingScaled = balance
        ? scaled(balance.accruedDays, DAYS_SCALE) - scaled(balance.usedDays, DAYS_SCALE)
        : 0n;
      if (!balance || remainingScaled < requestedScaled) {
        throw new LeaveInsufficientBalanceError(
          leave.leaveType,
          formatDays(remainingScaled > 0n ? remainingScaled : 0n),
          leave.daysRequested,
        );
      }
      await deps.repository.incrementLeaveBalanceUsed(
        input.tenantId,
        balance.id,
        leave.daysRequested,
        input.updatedBy ?? null,
        tx,
      );
    }

    for (const day of days) {
      const existingAtt = await deps.repository.findAttendanceByEmployeeDate(
        input.tenantId,
        leave.employeeId,
        day,
        tx,
      );
      if (existingAtt) {
        if (existingAtt.isLocked) {
          throw new AttendanceLockedError(existingAtt.uuid);
        }
        await deps.repository.updateAttendance(
          input.tenantId,
          existingAtt.uuid,
          { status: attendanceStatus, updatedBy: input.updatedBy ?? null },
          tx,
        );
      } else {
        await deps.repository.createAttendance(
          input.tenantId,
          {
            companyUuid: leave.companyUuid,
            employeeId: leave.employeeId,
            attendanceDate: day,
            status: attendanceStatus,
            regularHours: "0.00",
            overtimeHours: "0.00",
            notes: `Auto-populated from approved ${leave.leaveType} Leave (LEV-002)`,
            createdBy: input.updatedBy ?? null,
          },
          tx,
        );
      }
    }

    return deps.repository.updateLeaveRequest(
      input.tenantId,
      leave.uuid,
      {
        status: LeaveStatus.Approved,
        approvedByUserUuid: input.userUuid,
        approvedAt: new Date(),
        updatedBy: input.updatedBy ?? null,
      },
      tx,
    );
  });
}

export async function rejectLeaveRequest(
  input: {
    tenantId: bigint;
    userUuid: string;
    leaveRequestUuid: string;
    rejectionReason?: string | null;
    updatedBy?: bigint | null;
  },
  deps: LeaveServiceDeps,
): Promise<LeaveRequest> {
  await requireLeavePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    LEAVE_PERMISSIONS.approve,
  );
  const leave = await deps.repository.findLeaveRequestByUuid(input.tenantId, input.leaveRequestUuid);
  if (!leave) {
    throw new LeaveRequestNotFoundError(input.leaveRequestUuid);
  }
  if (leave.status !== LeaveStatus.Requested) {
    throw new InvalidLeaveStatusTransitionError(leave.status, LeaveStatus.Rejected);
  }
  return deps.repository.updateLeaveRequest(input.tenantId, leave.uuid, {
    status: LeaveStatus.Rejected,
    rejectionReason: normalizeOptional(input.rejectionReason),
    updatedBy: input.updatedBy ?? null,
  });
}

export async function markLeaveTaken(
  input: { tenantId: bigint; userUuid: string; leaveRequestUuid: string; updatedBy?: bigint | null },
  deps: LeaveServiceDeps,
): Promise<LeaveRequest> {
  await requireLeavePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    LEAVE_PERMISSIONS.approve,
  );
  const leave = await deps.repository.findLeaveRequestByUuid(input.tenantId, input.leaveRequestUuid);
  if (!leave) {
    throw new LeaveRequestNotFoundError(input.leaveRequestUuid);
  }
  if (leave.status !== LeaveStatus.Approved) {
    throw new InvalidLeaveStatusTransitionError(leave.status, LeaveStatus.Taken);
  }
  return deps.repository.updateLeaveRequest(input.tenantId, leave.uuid, {
    status: LeaveStatus.Taken,
    updatedBy: input.updatedBy ?? null,
  });
}
