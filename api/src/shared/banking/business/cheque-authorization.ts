import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PermissionDeniedError } from "../domain/errors/banking.errors";

/** Approved Cheque permission keys (`permission-matrix.md`, `module.manifest.ts`, ADR-028 §3). */
export const CHEQUE_PERMISSIONS = {
  view: "banking.cheque.view",
  create: "banking.cheque.create",
  clear: "banking.cheque.clear",
  bounce: "banking.cheque.bounce",
  cancel: "banking.cheque.cancel",
} as const;

export type ChequePermissionKey = (typeof CHEQUE_PERMISSIONS)[keyof typeof CHEQUE_PERMISSIONS];

export async function requireChequePermission(
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract,
  tenantId: bigint,
  userUuid: string,
  permissionKey: ChequePermissionKey,
): Promise<void> {
  const allowed = await authorizationPermissionCheck.hasPermission({ tenantId, userUuid, permissionKey });
  if (!allowed) {
    throw new PermissionDeniedError(userUuid, permissionKey);
  }
}
