import { z } from "zod";
import { LeaveStatus, LeaveType } from "../../../business/payroll-types";

const calendarDateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Expected YYYY-MM-DD date")
  .transform((value) => new Date(`${value}T00:00:00.000Z`));

export const leaveRequestUuidParamSchema = z.object({
  leaveRequestUuid: z.string().uuid(),
});

export const setLeaveBalanceRequestSchema = z.object({
  employeeUuid: z.string().uuid(),
  leaveType: z.nativeEnum(LeaveType),
  year: z.number().int().min(2000).max(2100),
  accruedDays: z.string().min(1),
});

export const listLeaveBalancesQuerySchema = z.object({
  companyUuid: z.string().uuid(),
  year: z.coerce.number().int().min(2000).max(2100).optional(),
  employeeUuid: z.string().uuid().optional(),
});

export const createLeaveRequestSchema = z.object({
  employeeUuid: z.string().uuid(),
  leaveType: z.nativeEnum(LeaveType),
  startDate: calendarDateSchema,
  endDate: calendarDateSchema,
  reason: z.string().trim().max(255).nullable().optional(),
});

export const listLeaveRequestsQuerySchema = z.object({
  companyUuid: z.string().uuid(),
  employeeUuid: z.string().uuid().optional(),
  status: z.nativeEnum(LeaveStatus).optional(),
});

export const rejectLeaveRequestSchema = z.object({
  rejectionReason: z.string().trim().max(255).nullable().optional(),
});
