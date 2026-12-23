import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PermissionDeniedError } from "../domain/errors/sales.errors";

/** Approved Collection permission keys (`permission-matrix.md`, `module.manifest.ts`, ADR-016 §3). */
export const COLLECTION_PERMISSIONS = {
  view: "sales.collection.view",
  create: "sales.collection.create",
  allocate: "sales.collection.allocate",
} as const;

export type CollectionPermissionKey = (typeof COLLECTION_PERMISSIONS)[keyof typeof COLLECTION_PERMISSIONS];

export async function requireCollectionPermission(
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract,
  tenantId: bigint,
  userUuid: string,
  permissionKey: CollectionPermissionKey,
): Promise<void> {
  const allowed = await authorizationPermissionCheck.hasPermission({ tenantId, userUuid, permissionKey });
  if (!allowed) {
    throw new PermissionDeniedError(userUuid, permissionKey);
  }
}
