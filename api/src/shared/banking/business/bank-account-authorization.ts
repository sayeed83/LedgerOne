import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PermissionDeniedError } from "../domain/errors/banking.errors";

/** Approved Bank Account permission keys (`permission-matrix.md`, `module.manifest.ts`, ADR-024 §5). */
export const BANK_ACCOUNT_PERMISSIONS = {
  view: "banking.bank_account.view",
  create: "banking.bank_account.create",
  edit: "banking.bank_account.edit",
  deactivate: "banking.bank_account.deactivate",
} as const;

export type BankAccountPermissionKey = (typeof BANK_ACCOUNT_PERMISSIONS)[keyof typeof BANK_ACCOUNT_PERMISSIONS];

export async function requireBankAccountPermission(
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract,
  tenantId: bigint,
  userUuid: string,
  permissionKey: BankAccountPermissionKey,
): Promise<void> {
  const allowed = await authorizationPermissionCheck.hasPermission({ tenantId, userUuid, permissionKey });
  if (!allowed) {
    throw new PermissionDeniedError(userUuid, permissionKey);
  }
}
