import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PermissionDeniedError } from "../domain/errors/sales.errors";

/** Approved Credit Note permission keys (`permission-matrix.md`, `module.manifest.ts`, ADR-014 §3). */
export const CREDIT_NOTE_PERMISSIONS = {
  view: "sales.credit_note.view",
  create: "sales.credit_note.create",
  post: "sales.credit_note.post",
  apply: "sales.credit_note.apply",
} as const;

export type CreditNotePermissionKey = (typeof CREDIT_NOTE_PERMISSIONS)[keyof typeof CREDIT_NOTE_PERMISSIONS];

export async function requireCreditNotePermission(
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract,
  tenantId: bigint,
  userUuid: string,
  permissionKey: CreditNotePermissionKey,
): Promise<void> {
  const allowed = await authorizationPermissionCheck.hasPermission({ tenantId, userUuid, permissionKey });
  if (!allowed) {
    throw new PermissionDeniedError(userUuid, permissionKey);
  }
}
