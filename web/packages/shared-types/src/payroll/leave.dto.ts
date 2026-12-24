// Mirrors api/src/shared/payroll/presentation/dto/ for Chapter 77 — Leave (ADR-038).

export enum LeaveType {
  Vacation = "VACATION",
  Sick = "SICK",
  Personal = "PERSONAL",
  Bereavement = "BEREAVEMENT",
  Unpaid = "UNPAID",
}

export enum LeaveStatus {
  Requested = "REQUESTED",
  Approved = "APPROVED",
  Rejected = "REJECTED",
  Taken = "TAKEN",
}

export interface LeaveBalanceResponseDto {
  uuid: string;
  companyUuid: string;
  employeeUuid: string | null;
  leaveType: LeaveType;
  year: number;
  accruedDays: string;
  usedDays: string;
  remainingDays: string;
  createdAt: string;
  updatedAt: string;
}

export interface SetLeaveBalanceDto {
  employeeUuid: string;
  leaveType: LeaveType;
  year: number;
  accruedDays: string;
}

export interface LeaveRequestResponseDto {
  uuid: string;
  companyUuid: string;
  employeeUuid: string | null;
  leaveType: LeaveType;
  isPaid: boolean;
  startDate: string;
  endDate: string;
  daysRequested: string;
  status: LeaveStatus;
  requestedByUserUuid: string;
  approvedByUserUuid: string | null;
  approvedAt: string | null;
  rejectionReason: string | null;
  reason: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateLeaveRequestDto {
  employeeUuid: string;
  leaveType: LeaveType;
  startDate: string;
  endDate: string;
  reason?: string | null;
}

export interface RejectLeaveRequestDto {
  rejectionReason?: string | null;
}
