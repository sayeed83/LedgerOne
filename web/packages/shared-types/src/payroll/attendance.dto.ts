// Mirrors api/src/shared/payroll/presentation/dto/ for Chapter 76 — Attendance (ADR-037).

export enum AttendanceStatus {
  Present = "PRESENT",
  Absent = "ABSENT",
  HalfDay = "HALF_DAY",
  OnLeavePaid = "ON_LEAVE_PAID",
  OnLeaveUnpaid = "ON_LEAVE_UNPAID",
}

export interface AttendanceResponseDto {
  uuid: string;
  companyUuid: string;
  employeeUuid: string | null;
  attendanceDate: string;
  status: AttendanceStatus;
  clockInAt: string | null;
  clockOutAt: string | null;
  regularHours: string;
  overtimeHours: string;
  isLocked: boolean;
  lockedAt: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateAttendanceDto {
  employeeUuid: string;
  attendanceDate: string;
  status: AttendanceStatus;
  clockInAt?: string | null;
  clockOutAt?: string | null;
  regularHours?: string;
  overtimeHours?: string;
  notes?: string | null;
}

export interface UpdateAttendanceDto {
  status?: AttendanceStatus;
  clockInAt?: string | null;
  clockOutAt?: string | null;
  regularHours?: string;
  overtimeHours?: string;
  notes?: string | null;
}

export interface LockAttendancePeriodDto {
  companyUuid: string;
  fromDate: string;
  toDate: string;
}

export interface ListAttendanceFilterDto {
  employeeUuid?: string;
  fromDate?: string;
  toDate?: string;
}
