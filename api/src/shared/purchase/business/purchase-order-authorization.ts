import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PermissionDeniedError } from "../domain/errors/purchase.errors";

/** Approved Purchase Order permission keys (`permission-matrix.md`, `module.manifest.ts`, ADR-019 §3). */
export const PURCHASE_ORDER_PERMISSIONS = {
  view: "purchase.purchase_order.view",
  create: "purchase.purchase_order.create",
  edit: "purchase.purchase_order.edit",
  confirm: "purchase.purchase_order.confirm",
  cancel: "purchase.purchase_order.cancel",
} as const;

export type PurchaseOrderPermissionKey = (typeof PURCHASE_ORDER_PERMISSIONS)[keyof typeof PURCHASE_ORDER_PERMISSIONS];

export async function requirePurchaseOrderPermission(
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract,
  tenantId: bigint,
  userUuid: string,
  permissionKey: PurchaseOrderPermissionKey,
): Promise<void> {
  const allowed = await authorizationPermissionCheck.hasPermission({ tenantId, userUuid, permissionKey });
  if (!allowed) {
    throw new PermissionDeniedError(userUuid, permissionKey);
  }
}
