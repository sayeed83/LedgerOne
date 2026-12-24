import { z } from "zod";
import { LeaveStatus, LeaveType } from "../../../business/payroll-types";

export const leaveBalanceResponseSchema = z.object({
  uuid: z.string().uuid(),
  companyUuid: z.string().uuid(),
  employeeUuid: z.string().uuid().nullable(),
  leaveType: z.nativeEnum(LeaveType),
  year: z.number().int(),
  accruedDays: z.string(),
  usedDays: z.string(),
  remainingDays: z.string(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export const leaveRequestResponseSchema = z.object({
  uuid: z.string().uuid(),
  companyUuid: z.string().uuid(),
  employeeUuid: z.string().uuid().nullable(),
  leaveType: z.nativeEnum(LeaveType),
  isPaid: z.boolean(),
  startDate: z.string(),
  endDate: z.string(),
  daysRequested: z.string(),
  status: z.nativeEnum(LeaveStatus),
  requestedByUserUuid: z.string().uuid(),
  approvedByUserUuid: z.string().uuid().nullable(),
  approvedAt: z.date().nullable(),
  rejectionReason: z.string().nullable(),
  reason: z.string().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type LeaveBalanceResponse = z.infer<typeof leaveBalanceResponseSchema>;
export type LeaveRequestResponse = z.infer<typeof leaveRequestResponseSchema>;

const isoDate = (date: Date) => date.toISOString().slice(0, 10);

interface LeaveBalanceLike {
  uuid: string;
  companyUuid: string;
  employeeUuid?: string;
  leaveType: LeaveType;
  year: number;
  accruedDays: string;
  usedDays: string;
  remainingDays: string;
  createdAt: Date;
  updatedAt: Date;
}

interface LeaveRequestLike {
  uuid: string;
  companyUuid: string;
  employeeUuid?: string;
  leaveType: LeaveType;
  isPaid: boolean;
  startDate: Date;
  endDate: Date;
  daysRequested: string;
  status: LeaveStatus;
  requestedByUserUuid: string;
  approvedByUserUuid: string | null;
  approvedAt: Date | null;
  rejectionReason: string | null;
  reason: string | null;
  createdAt: Date;
  updatedAt: Date;
}

/** Omits internal `id`/`tenantId`/`employeeId`/audit fields (PK-003). */
export function toLeaveBalanceResponse(balance: LeaveBalanceLike): LeaveBalanceResponse {
  return {
    uuid: balance.uuid,
    companyUuid: balance.companyUuid,
    employeeUuid: balance.employeeUuid ?? null,
    leaveType: balance.leaveType,
    year: balance.year,
    accruedDays: balance.accruedDays,
    usedDays: balance.usedDays,
    remainingDays: balance.remainingDays,
    createdAt: balance.createdAt,
    updatedAt: balance.updatedAt,
  };
}

/** Omits internal `id`/`tenantId`/`employeeId`/audit fields (PK-003). */
export function toLeaveRequestResponse(req: LeaveRequestLike): LeaveRequestResponse {
  return {
    uuid: req.uuid,
    companyUuid: req.companyUuid,
    employeeUuid: req.employeeUuid ?? null,
    leaveType: req.leaveType,
    isPaid: req.isPaid,
    startDate: isoDate(req.startDate),
    endDate: isoDate(req.endDate),
    daysRequested: req.daysRequested,
    status: req.status,
    requestedByUserUuid: req.requestedByUserUuid,
    approvedByUserUuid: req.approvedByUserUuid,
    approvedAt: req.approvedAt,
    rejectionReason: req.rejectionReason,
    reason: req.reason,
    createdAt: req.createdAt,
    updatedAt: req.updatedAt,
  };
}
