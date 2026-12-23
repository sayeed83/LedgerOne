import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PermissionDeniedError } from "../domain/errors/banking.errors";

/** Approved Receipt permission keys (`permission-matrix.md`, `module.manifest.ts`, ADR-025 §4). */
export const RECEIPT_PERMISSIONS = {
  view: "banking.receipt.view",
  create: "banking.receipt.create",
  post: "banking.receipt.post",
} as const;

export type ReceiptPermissionKey = (typeof RECEIPT_PERMISSIONS)[keyof typeof RECEIPT_PERMISSIONS];

export async function requireReceiptPermission(
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract,
  tenantId: bigint,
  userUuid: string,
  permissionKey: ReceiptPermissionKey,
): Promise<void> {
  const allowed = await authorizationPermissionCheck.hasPermission({ tenantId, userUuid, permissionKey });
  if (!allowed) {
    throw new PermissionDeniedError(userUuid, permissionKey);
  }
}
