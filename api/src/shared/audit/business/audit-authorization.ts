import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PermissionDeniedError } from "../domain/errors/audit.errors";

export const AUDIT_PERMISSIONS = {
  view: "audit.log.view",
  record: "audit.log.record",
} as const;

export type AuditPermissionKey = (typeof AUDIT_PERMISSIONS)[keyof typeof AUDIT_PERMISSIONS];

export async function requireAuditPermission(
  checker: IAuthorizationPermissionCheckContract,
  tenantId: bigint,
  userUuid: string,
  permissionKey: AuditPermissionKey,
): Promise<void> {
  const allowed = await checker.hasPermission({ tenantId, userUuid, permissionKey });
  if (!allowed) {
    throw new PermissionDeniedError(userUuid, permissionKey);
  }
}
