import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PermissionDeniedError } from "../domain/errors/reporting.errors";

/** Approved Reporting permission keys (ADR-040 §7). */
export const REPORTING_PERMISSIONS = {
  reportView: "reporting.report.view",
  dashboardView: "reporting.dashboard.view",
  dashboardManage: "reporting.dashboard.manage",
  kpiView: "reporting.kpi.view",
  kpiManage: "reporting.kpi.manage",
} as const;

export type ReportingPermissionKey =
  (typeof REPORTING_PERMISSIONS)[keyof typeof REPORTING_PERMISSIONS];

export async function requireReportingPermission(
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract,
  tenantId: bigint,
  userUuid: string,
  permissionKey: ReportingPermissionKey,
): Promise<void> {
  const allowed = await authorizationPermissionCheck.hasPermission({
    tenantId,
    userUuid,
    permissionKey,
  });
  if (!allowed) {
    throw new PermissionDeniedError(userUuid, permissionKey);
  }
}
