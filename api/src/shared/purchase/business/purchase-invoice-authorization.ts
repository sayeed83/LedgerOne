import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PermissionDeniedError } from "../domain/errors/purchase.errors";

/** Approved Purchase Invoice permission keys (`permission-matrix.md`, `module.manifest.ts`, ADR-021 §4). */
export const PURCHASE_INVOICE_PERMISSIONS = {
  view: "purchase.purchase_invoice.view",
  create: "purchase.purchase_invoice.create",
  match: "purchase.purchase_invoice.match",
  post: "purchase.purchase_invoice.post",
} as const;

export type PurchaseInvoicePermissionKey = (typeof PURCHASE_INVOICE_PERMISSIONS)[keyof typeof PURCHASE_INVOICE_PERMISSIONS];

export async function requirePurchaseInvoicePermission(
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract,
  tenantId: bigint,
  userUuid: string,
  permissionKey: PurchaseInvoicePermissionKey,
): Promise<void> {
  const allowed = await authorizationPermissionCheck.hasPermission({ tenantId, userUuid, permissionKey });
  if (!allowed) {
    throw new PermissionDeniedError(userUuid, permissionKey);
  }
}
