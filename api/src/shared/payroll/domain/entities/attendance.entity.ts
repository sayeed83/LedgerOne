import { AttendanceStatus } from "../enums/attendance-status.enum";

/** Domain entity for a daily Employee Attendance record (00_BUSINESS_RULES.md Ch.76, ATT-001, ATT-002, ADR-037). */
export class Attendance {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly companyUuid: string,
    public readonly employeeId: bigint,
    public readonly attendanceDate: Date,
    public readonly status: AttendanceStatus,
    public readonly clockInAt: Date | null,
    public readonly clockOutAt: Date | null,
    public readonly regularHours: string,
    public readonly overtimeHours: string,
    public readonly isLocked: boolean,
    public readonly lockedAt: Date | null,
    public readonly notes: string | null,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly createdBy: bigint | null,
    public readonly updatedBy: bigint | null,
    public readonly deletedAt: Date | null,
    public readonly employeeUuid?: string,
  ) {}
}

export interface CreateAttendanceProps {
  companyUuid: string;
  employeeId: bigint;
  attendanceDate: Date;
  status: AttendanceStatus;
  clockInAt?: Date | null;
  clockOutAt?: Date | null;
  regularHours?: string;
  overtimeHours?: string;
  notes?: string | null;
  createdBy?: bigint | null;
}

export interface UpdateAttendanceProps {
  status?: AttendanceStatus;
  clockInAt?: Date | null;
  clockOutAt?: Date | null;
  regularHours?: string;
  overtimeHours?: string;
  isLocked?: boolean;
  lockedAt?: Date | null;
  notes?: string | null;
  updatedBy?: bigint | null;
}
