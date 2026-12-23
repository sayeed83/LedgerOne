import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PermissionDeniedError } from "../domain/errors/sales.errors";

/** Approved Invoice permission keys (`permission-matrix.md`, `module.manifest.ts`, ADR-013 §4). */
export const INVOICE_PERMISSIONS = {
  view: "sales.invoice.view",
  create: "sales.invoice.create",
  post: "sales.invoice.post",
} as const;

export type InvoicePermissionKey = (typeof INVOICE_PERMISSIONS)[keyof typeof INVOICE_PERMISSIONS];

export async function requireInvoicePermission(
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract,
  tenantId: bigint,
  userUuid: string,
  permissionKey: InvoicePermissionKey,
): Promise<void> {
  const allowed = await authorizationPermissionCheck.hasPermission({ tenantId, userUuid, permissionKey });
  if (!allowed) {
    throw new PermissionDeniedError(userUuid, permissionKey);
  }
}
