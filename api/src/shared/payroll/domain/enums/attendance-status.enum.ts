/** Daily attendance classification including paid/unpaid leave distinction (Ch.76.12, ADR-037). */
export enum AttendanceStatus {
  Present = "PRESENT",
  Absent = "ABSENT",
  HalfDay = "HALF_DAY",
  OnLeavePaid = "ON_LEAVE_PAID",
  OnLeaveUnpaid = "ON_LEAVE_UNPAID",
}
