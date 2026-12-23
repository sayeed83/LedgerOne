import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PermissionDeniedError } from "../domain/errors/sales.errors";

/** Approved Sales Order permission keys (`permission-matrix.md`, `module.manifest.ts`, ADR-011 §7). */
export const SALES_ORDER_PERMISSIONS = {
  view: "sales.sales_order.view",
  create: "sales.sales_order.create",
  edit: "sales.sales_order.edit",
  confirm: "sales.sales_order.confirm",
  cancel: "sales.sales_order.cancel",
  overrideCredit: "sales.sales_order.override_credit",
} as const;

export type SalesOrderPermissionKey = (typeof SALES_ORDER_PERMISSIONS)[keyof typeof SALES_ORDER_PERMISSIONS];

export async function requireSalesOrderPermission(
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract,
  tenantId: bigint,
  userUuid: string,
  permissionKey: SalesOrderPermissionKey,
): Promise<void> {
  const allowed = await authorizationPermissionCheck.hasPermission({ tenantId, userUuid, permissionKey });
  if (!allowed) {
    throw new PermissionDeniedError(userUuid, permissionKey);
  }
}
