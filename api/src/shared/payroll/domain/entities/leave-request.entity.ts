import { LeaveStatus } from "../enums/leave-status.enum";
import { LeaveType } from "../enums/leave-type.enum";

/** Domain entity for an Employee Leave request (Ch.77, LEV-001–LEV-003, ADR-038). */
export class LeaveRequest {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly companyUuid: string,
    public readonly employeeId: bigint,
    public readonly leaveType: LeaveType,
    public readonly isPaid: boolean,
    public readonly startDate: Date,
    public readonly endDate: Date,
    public readonly daysRequested: string,
    public readonly status: LeaveStatus,
    public readonly requestedByUserUuid: string,
    public readonly approvedByUserUuid: string | null,
    public readonly approvedAt: Date | null,
    public readonly rejectionReason: string | null,
    public readonly reason: string | null,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly createdBy: bigint | null,
    public readonly updatedBy: bigint | null,
    public readonly deletedAt: Date | null,
    public readonly employeeUuid?: string,
  ) {}
}

export interface CreateLeaveRequestProps {
  companyUuid: string;
  employeeId: bigint;
  leaveType: LeaveType;
  isPaid: boolean;
  startDate: Date;
  endDate: Date;
  daysRequested: string;
  requestedByUserUuid: string;
  reason?: string | null;
  createdBy?: bigint | null;
}

export interface UpdateLeaveRequestProps {
  status?: LeaveStatus;
  approvedByUserUuid?: string | null;
  approvedAt?: Date | null;
  rejectionReason?: string | null;
  updatedBy?: bigint | null;
}
