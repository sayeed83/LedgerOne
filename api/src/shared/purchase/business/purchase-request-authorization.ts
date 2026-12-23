import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PermissionDeniedError } from "../domain/errors/purchase.errors";

/** Approved Purchase Request permission keys (`permission-matrix.md`, `module.manifest.ts`, ADR-018 §3). */
export const PURCHASE_REQUEST_PERMISSIONS = {
  view: "purchase.purchase_request.view",
  create: "purchase.purchase_request.create",
  edit: "purchase.purchase_request.edit",
  submit: "purchase.purchase_request.submit",
  approve: "purchase.purchase_request.approve",
} as const;

export type PurchaseRequestPermissionKey = (typeof PURCHASE_REQUEST_PERMISSIONS)[keyof typeof PURCHASE_REQUEST_PERMISSIONS];

export async function requirePurchaseRequestPermission(
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract,
  tenantId: bigint,
  userUuid: string,
  permissionKey: PurchaseRequestPermissionKey,
): Promise<void> {
  const allowed = await authorizationPermissionCheck.hasPermission({ tenantId, userUuid, permissionKey });
  if (!allowed) {
    throw new PermissionDeniedError(userUuid, permissionKey);
  }
}
