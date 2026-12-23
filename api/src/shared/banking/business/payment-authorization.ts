import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PermissionDeniedError } from "../domain/errors/banking.errors";

/** Approved Payment permission keys (`permission-matrix.md`, `module.manifest.ts`, ADR-026 §3). */
export const PAYMENT_PERMISSIONS = {
  view: "banking.payment.view",
  create: "banking.payment.create",
  submit: "banking.payment.submit",
  approve: "banking.payment.approve",
  post: "banking.payment.post",
} as const;

export type PaymentPermissionKey = (typeof PAYMENT_PERMISSIONS)[keyof typeof PAYMENT_PERMISSIONS];

export async function requirePaymentPermission(
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract,
  tenantId: bigint,
  userUuid: string,
  permissionKey: PaymentPermissionKey,
): Promise<void> {
  const allowed = await authorizationPermissionCheck.hasPermission({ tenantId, userUuid, permissionKey });
  if (!allowed) {
    throw new PermissionDeniedError(userUuid, permissionKey);
  }
}
