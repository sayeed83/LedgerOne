// Authoritative Business-layer permission check for the Price List use cases
// (09_SECURITY_GUIDELINES.md AUTHZ-003, 03_ARCHITECTURE.md Ch.9.8, ADR-008
// §5). Each use case calls `requirePermission` as its first step, on every
// call — no caching — before any lookup or validation, so a denied caller
// learns nothing about the resources it named. Goes only through
// Authorization's published permission-check contract (ADR-008), never its
// internals or role data. Mirrors `price-list-line-rules.ts`'s non-`.service.ts`
// helper placement.
import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PermissionDeniedError } from "../domain/errors/sales.errors";

/** The approved Price List permission keys (`permission-matrix.md`; declared in `module.manifest.ts`). */
export const PRICE_LIST_PERMISSIONS = {
  view: "sales.price_list.view",
  create: "sales.price_list.create",
  edit: "sales.price_list.edit",
  lineCreate: "sales.price_list_line.create",
  lineEdit: "sales.price_list_line.edit",
  lineDelete: "sales.price_list_line.delete",
  lineReplace: "sales.price_list_line.replace",
  customerAssignPriceList: "sales.customer.assign_price_list",
} as const;

export type PriceListPermissionKey = (typeof PRICE_LIST_PERMISSIONS)[keyof typeof PRICE_LIST_PERMISSIONS];

/**
 * Throws `PermissionDeniedError` unless the caller holds `permissionKey` in
 * the tenant. `tenantId`/`userUuid` must be the server-derived identity
 * (request context or a job's System Identity), never client input (MT-004).
 * Authorization/infrastructure failures propagate unchanged (ADR-008 §2).
 */
export async function requirePermission(
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract,
  tenantId: bigint,
  userUuid: string,
  permissionKey: PriceListPermissionKey,
): Promise<void> {
  const allowed = await authorizationPermissionCheck.hasPermission({ tenantId, userUuid, permissionKey });
  if (!allowed) {
    throw new PermissionDeniedError(userUuid, permissionKey);
  }
}
