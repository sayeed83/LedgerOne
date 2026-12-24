/** Fixed Leave types with policy-driven paid/unpaid classification (Ch.77, LEV-003, Ch.77.12, ADR-038). */
export enum LeaveType {
  Vacation = "VACATION",
  Sick = "SICK",
  Personal = "PERSONAL",
  Bereavement = "BEREAVEMENT",
  Unpaid = "UNPAID",
}

export const LEAVE_TYPE_POLICY: Readonly<
  Record<LeaveType, { isPaid: boolean; requiresBalance: boolean }>
> = {
  [LeaveType.Vacation]: { isPaid: true, requiresBalance: true },
  [LeaveType.Sick]: { isPaid: true, requiresBalance: true },
  [LeaveType.Personal]: { isPaid: true, requiresBalance: true },
  [LeaveType.Bereavement]: { isPaid: true, requiresBalance: false },
  [LeaveType.Unpaid]: { isPaid: false, requiresBalance: false },
};
