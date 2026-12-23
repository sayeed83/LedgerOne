import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PermissionDeniedError } from "../domain/errors/sales.errors";

/** Approved Sales Return permission keys (`permission-matrix.md`, `module.manifest.ts`, ADR-015 §4). */
export const SALES_RETURN_PERMISSIONS = {
  view: "sales.sales_return.view",
  create: "sales.sales_return.create",
  approve: "sales.sales_return.approve",
  receive: "sales.sales_return.receive",
  inspect: "sales.sales_return.inspect",
  complete: "sales.sales_return.complete",
} as const;

export type SalesReturnPermissionKey = (typeof SALES_RETURN_PERMISSIONS)[keyof typeof SALES_RETURN_PERMISSIONS];

export async function requireSalesReturnPermission(
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract,
  tenantId: bigint,
  userUuid: string,
  permissionKey: SalesReturnPermissionKey,
): Promise<void> {
  const allowed = await authorizationPermissionCheck.hasPermission({ tenantId, userUuid, permissionKey });
  if (!allowed) {
    throw new PermissionDeniedError(userUuid, permissionKey);
  }
}
