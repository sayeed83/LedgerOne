import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PermissionDeniedError } from "../domain/errors/purchase.errors";

/** Approved Goods Receipt permission keys (`permission-matrix.md`, `module.manifest.ts`, ADR-020 §4). */
export const GOODS_RECEIPT_PERMISSIONS = {
  view: "purchase.goods_receipt.view",
  create: "purchase.goods_receipt.create",
  inspect: "purchase.goods_receipt.inspect",
  accept: "purchase.goods_receipt.accept",
} as const;

export type GoodsReceiptPermissionKey = (typeof GOODS_RECEIPT_PERMISSIONS)[keyof typeof GOODS_RECEIPT_PERMISSIONS];

export async function requireGoodsReceiptPermission(
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract,
  tenantId: bigint,
  userUuid: string,
  permissionKey: GoodsReceiptPermissionKey,
): Promise<void> {
  const allowed = await authorizationPermissionCheck.hasPermission({ tenantId, userUuid, permissionKey });
  if (!allowed) {
    throw new PermissionDeniedError(userUuid, permissionKey);
  }
}
