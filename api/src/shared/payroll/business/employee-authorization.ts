import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PermissionDeniedError } from "../domain/errors/payroll.errors";

/** Approved Employee permission keys (`permission-matrix.md`, `module.manifest.ts`, ADR-036 §5). */
export const EMPLOYEE_PERMISSIONS = {
  view: "payroll.employee.view",
  create: "payroll.employee.create",
  edit: "payroll.employee.edit",
  manageCompensation: "payroll.employee.manage_compensation",
  terminate: "payroll.employee.terminate",
} as const;

export type EmployeePermissionKey =
  (typeof EMPLOYEE_PERMISSIONS)[keyof typeof EMPLOYEE_PERMISSIONS];

export async function requireEmployeePermission(
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract,
  tenantId: bigint,
  userUuid: string,
  permissionKey: EmployeePermissionKey,
): Promise<void> {
  const allowed = await authorizationPermissionCheck.hasPermission({ tenantId, userUuid, permissionKey });
  if (!allowed) {
    throw new PermissionDeniedError(userUuid, permissionKey);
  }
}
