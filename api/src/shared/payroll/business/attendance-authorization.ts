import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PermissionDeniedError } from "../domain/errors/payroll.errors";

/** Approved Attendance permission keys (`permission-matrix.md`, `module.manifest.ts`, ADR-037 §5). */
export const ATTENDANCE_PERMISSIONS = {
  view: "payroll.attendance.view",
  create: "payroll.attendance.create",
  edit: "payroll.attendance.edit",
  lock: "payroll.attendance.lock",
} as const;

export type AttendancePermissionKey =
  (typeof ATTENDANCE_PERMISSIONS)[keyof typeof ATTENDANCE_PERMISSIONS];

export async function requireAttendancePermission(
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract,
  tenantId: bigint,
  userUuid: string,
  permissionKey: AttendancePermissionKey,
): Promise<void> {
  const allowed = await authorizationPermissionCheck.hasPermission({ tenantId, userUuid, permissionKey });
  if (!allowed) {
    throw new PermissionDeniedError(userUuid, permissionKey);
  }
}
