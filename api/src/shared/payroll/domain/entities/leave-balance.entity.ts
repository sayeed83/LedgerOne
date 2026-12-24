import { LeaveType } from "../enums/leave-type.enum";

/** Domain entity for an Employee's annual Leave balance (Ch.77, LEV-001, ADR-038). */
export class LeaveBalance {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly companyUuid: string,
    public readonly employeeId: bigint,
    public readonly leaveType: LeaveType,
    public readonly year: number,
    public readonly accruedDays: string,
    public readonly usedDays: string,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly createdBy: bigint | null,
    public readonly updatedBy: bigint | null,
    public readonly deletedAt: Date | null,
    public readonly employeeUuid?: string,
  ) {}

  get remainingDays(): string {
    return (Number(this.accruedDays) - Number(this.usedDays)).toFixed(2);
  }
}

export interface UpsertLeaveBalanceProps {
  companyUuid: string;
  employeeId: bigint;
  leaveType: LeaveType;
  year: number;
  accruedDays: string;
  actorId?: bigint | null;
}
