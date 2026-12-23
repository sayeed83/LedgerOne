import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PermissionDeniedError } from "../domain/errors/sales.errors";

/** Approved Delivery permission keys (`permission-matrix.md`, `module.manifest.ts`, ADR-012 §4). */
export const DELIVERY_PERMISSIONS = {
  view: "sales.delivery.view",
  create: "sales.delivery.create",
  dispatch: "sales.delivery.dispatch",
  complete: "sales.delivery.complete",
} as const;

export type DeliveryPermissionKey = (typeof DELIVERY_PERMISSIONS)[keyof typeof DELIVERY_PERMISSIONS];

export async function requireDeliveryPermission(
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract,
  tenantId: bigint,
  userUuid: string,
  permissionKey: DeliveryPermissionKey,
): Promise<void> {
  const allowed = await authorizationPermissionCheck.hasPermission({ tenantId, userUuid, permissionKey });
  if (!allowed) {
    throw new PermissionDeniedError(userUuid, permissionKey);
  }
}
