import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PermissionDeniedError } from "../domain/errors/purchase.errors";

/** Approved Vendor permission keys (`permission-matrix.md`, `module.manifest.ts`, ADR-017 §4). */
export const VENDOR_PERMISSIONS = {
  view: "purchase.vendor.view",
  create: "purchase.vendor.create",
  edit: "purchase.vendor.edit",
  qualify: "purchase.vendor.qualify",
  editBanking: "purchase.vendor.edit_banking",
} as const;

export type VendorPermissionKey = (typeof VENDOR_PERMISSIONS)[keyof typeof VENDOR_PERMISSIONS];

export async function requireVendorPermission(
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract,
  tenantId: bigint,
  userUuid: string,
  permissionKey: VendorPermissionKey,
): Promise<void> {
  const allowed = await authorizationPermissionCheck.hasPermission({ tenantId, userUuid, permissionKey });
  if (!allowed) {
    throw new PermissionDeniedError(userUuid, permissionKey);
  }
}
