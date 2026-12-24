import { z } from "zod";
import { AttendanceStatus } from "../../../business/payroll-types";

export const attendanceResponseSchema = z.object({
  uuid: z.string().uuid(),
  companyUuid: z.string().uuid(),
  employeeUuid: z.string().uuid().nullable(),
  attendanceDate: z.string(),
  status: z.nativeEnum(AttendanceStatus),
  clockInAt: z.date().nullable(),
  clockOutAt: z.date().nullable(),
  regularHours: z.string(),
  overtimeHours: z.string(),
  isLocked: z.boolean(),
  lockedAt: z.date().nullable(),
  notes: z.string().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type AttendanceResponse = z.infer<typeof attendanceResponseSchema>;

interface AttendanceLike {
  uuid: string;
  companyUuid: string;
  employeeUuid?: string;
  attendanceDate: Date;
  status: AttendanceStatus;
  clockInAt: Date | null;
  clockOutAt: Date | null;
  regularHours: string;
  overtimeHours: string;
  isLocked: boolean;
  lockedAt: Date | null;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const isoDate = (date: Date) => date.toISOString().slice(0, 10);

/** Omits internal `id`/`tenantId`/`employeeId`/audit fields (PK-003). */
export function toAttendanceResponse(att: AttendanceLike): AttendanceResponse {
  return {
    uuid: att.uuid,
    companyUuid: att.companyUuid,
    employeeUuid: att.employeeUuid ?? null,
    attendanceDate: isoDate(att.attendanceDate),
    status: att.status,
    clockInAt: att.clockInAt,
    clockOutAt: att.clockOutAt,
    regularHours: att.regularHours,
    overtimeHours: att.overtimeHours,
    isLocked: att.isLocked,
    lockedAt: att.lockedAt,
    notes: att.notes,
    createdAt: att.createdAt,
    updatedAt: att.updatedAt,
  };
}
