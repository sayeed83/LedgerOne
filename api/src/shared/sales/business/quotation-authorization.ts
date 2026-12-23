import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PermissionDeniedError } from "../domain/errors/sales.errors";

/** Approved Quotation permission keys (`permission-matrix.md`, `module.manifest.ts`, ADR-010 §7). */
export const QUOTATION_PERMISSIONS = {
  view: "sales.quotation.view",
  create: "sales.quotation.create",
  edit: "sales.quotation.edit",
  send: "sales.quotation.send",
  respond: "sales.quotation.respond",
  overridePrice: "sales.quotation.override_price",
} as const;

export type QuotationPermissionKey = (typeof QUOTATION_PERMISSIONS)[keyof typeof QUOTATION_PERMISSIONS];

export async function requireQuotationPermission(
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract,
  tenantId: bigint,
  userUuid: string,
  permissionKey: QuotationPermissionKey,
): Promise<void> {
  const allowed = await authorizationPermissionCheck.hasPermission({ tenantId, userUuid, permissionKey });
  if (!allowed) {
    throw new PermissionDeniedError(userUuid, permissionKey);
  }
}
