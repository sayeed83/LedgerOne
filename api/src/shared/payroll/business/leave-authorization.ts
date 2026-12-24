import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PermissionDeniedError } from "../domain/errors/payroll.errors";

/** Approved Leave permission keys (`permission-matrix.md`, `module.manifest.ts`, ADR-038 §6). */
export const LEAVE_PERMISSIONS = {
  view: "payroll.leave.view",
  request: "payroll.leave.request",
  approve: "payroll.leave.approve",
  manageBalance: "payroll.leave.manage_balance",
} as const;

export type LeavePermissionKey =
  (typeof LEAVE_PERMISSIONS)[keyof typeof LEAVE_PERMISSIONS];

export async function requireLeavePermission(
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract,
  tenantId: bigint,
  userUuid: string,
  permissionKey: LeavePermissionKey,
): Promise<void> {
  const allowed = await authorizationPermissionCheck.hasPermission({ tenantId, userUuid, permissionKey });
  if (!allowed) {
    throw new PermissionDeniedError(userUuid, permissionKey);
  }
}
