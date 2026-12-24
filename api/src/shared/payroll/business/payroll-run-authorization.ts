import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PermissionDeniedError } from "../domain/errors/payroll.errors";

/** Approved Salary, Payroll Run & Payslip permission keys (ADR-039 §4). */
export const PAYROLL_RUN_PERMISSIONS = {
  salaryView: "payroll.salary.view",
  salaryManage: "payroll.salary.manage",
  runView: "payroll.run.view",
  runCreate: "payroll.run.create",
  runApprove: "payroll.run.approve",
  runPost: "payroll.run.post",
  payslipView: "payroll.payslip.view",
} as const;

export type PayrollRunPermissionKey =
  (typeof PAYROLL_RUN_PERMISSIONS)[keyof typeof PAYROLL_RUN_PERMISSIONS];

export async function requirePayrollRunPermission(
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract,
  tenantId: bigint,
  userUuid: string,
  permissionKey: PayrollRunPermissionKey,
): Promise<void> {
  const allowed = await authorizationPermissionCheck.hasPermission({ tenantId, userUuid, permissionKey });
  if (!allowed) {
    throw new PermissionDeniedError(userUuid, permissionKey);
  }
}
