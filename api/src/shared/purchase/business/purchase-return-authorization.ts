import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PermissionDeniedError } from "../domain/errors/purchase.errors";

/** Approved Purchase Return permission keys (`permission-matrix.md`, `module.manifest.ts`, ADR-023 §4). */
export const PURCHASE_RETURN_PERMISSIONS = {
  view: "purchase.purchase_return.view",
  create: "purchase.purchase_return.create",
  ship: "purchase.purchase_return.ship",
  complete: "purchase.purchase_return.complete",
} as const;

export type PurchaseReturnPermissionKey = (typeof PURCHASE_RETURN_PERMISSIONS)[keyof typeof PURCHASE_RETURN_PERMISSIONS];

export async function requirePurchaseReturnPermission(
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract,
  tenantId: bigint,
  userUuid: string,
  permissionKey: PurchaseReturnPermissionKey,
): Promise<void> {
  const allowed = await authorizationPermissionCheck.hasPermission({ tenantId, userUuid, permissionKey });
  if (!allowed) {
    throw new PermissionDeniedError(userUuid, permissionKey);
  }
}
