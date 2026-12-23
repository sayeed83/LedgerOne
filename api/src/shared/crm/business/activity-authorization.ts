import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PermissionDeniedError } from "../domain/errors/crm.errors";

/** Approved Activity permission keys (`permission-matrix.md`, `module.manifest.ts`, ADR-034 §5). */
export const ACTIVITY_PERMISSIONS = {
  view: "crm.activity.view",
  create: "crm.activity.create",
  edit: "crm.activity.edit",
  complete: "crm.activity.complete",
} as const;

export type ActivityPermissionKey =
  (typeof ACTIVITY_PERMISSIONS)[keyof typeof ACTIVITY_PERMISSIONS];

export async function requireActivityPermission(
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract,
  tenantId: bigint,
  userUuid: string,
  permissionKey: ActivityPermissionKey,
): Promise<void> {
  const allowed = await authorizationPermissionCheck.hasPermission({ tenantId, userUuid, permissionKey });
  if (!allowed) {
    throw new PermissionDeniedError(userUuid, permissionKey);
  }
}
