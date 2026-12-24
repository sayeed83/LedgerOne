import { z } from "zod";
import { AttendanceStatus } from "../../../business/payroll-types";

const calendarDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD date")
  .transform((value) => new Date(`${value}T00:00:00.000Z`));

const optionalDateTimeSchema = z
  .string()
  .datetime({ offset: true })
  .transform((value) => new Date(value))
  .nullable()
  .optional();

export const attendanceUuidParamSchema = z.object({
  attendanceUuid: z.string().uuid(),
});

export const listAttendancesQuerySchema = z.object({
  companyUuid: z.string().uuid(),
  employeeUuid: z.string().uuid().optional(),
  fromDate: calendarDateSchema.optional(),
  toDate: calendarDateSchema.optional(),
});

export const createAttendanceRequestSchema = z.object({
  employeeUuid: z.string().uuid(),
  attendanceDate: calendarDateSchema,
  status: z.nativeEnum(AttendanceStatus),
  clockInAt: optionalDateTimeSchema,
  clockOutAt: optionalDateTimeSchema,
  regularHours: z.string().min(1).optional(),
  overtimeHours: z.string().min(1).optional(),
  notes: z.string().trim().max(255).nullable().optional(),
});

export const updateAttendanceRequestSchema = z.object({
  status: z.nativeEnum(AttendanceStatus).optional(),
  clockInAt: optionalDateTimeSchema,
  clockOutAt: optionalDateTimeSchema,
  regularHours: z.string().min(1).optional(),
  overtimeHours: z.string().min(1).optional(),
  notes: z.string().trim().max(255).nullable().optional(),
});

export const lockAttendancePeriodRequestSchema = z.object({
  companyUuid: z.string().uuid(),
  fromDate: calendarDateSchema,
  toDate: calendarDateSchema,
});
