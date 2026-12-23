import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PermissionDeniedError } from "../domain/errors/banking.errors";

/** Approved Bank Reconciliation permission keys (`permission-matrix.md`, `module.manifest.ts`, ADR-027 §3). */
export const RECONCILIATION_PERMISSIONS = {
  view: "banking.reconciliation.view",
  create: "banking.reconciliation.create",
  match: "banking.reconciliation.match",
  complete: "banking.reconciliation.complete",
} as const;

export type ReconciliationPermissionKey = (typeof RECONCILIATION_PERMISSIONS)[keyof typeof RECONCILIATION_PERMISSIONS];

export async function requireReconciliationPermission(
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract,
  tenantId: bigint,
  userUuid: string,
  permissionKey: ReconciliationPermissionKey,
): Promise<void> {
  const allowed = await authorizationPermissionCheck.hasPermission({ tenantId, userUuid, permissionKey });
  if (!allowed) {
    throw new PermissionDeniedError(userUuid, permissionKey);
  }
}
