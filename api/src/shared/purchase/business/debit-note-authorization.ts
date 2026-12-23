import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PermissionDeniedError } from "../domain/errors/purchase.errors";

/** Approved Debit Note permission keys (`permission-matrix.md`, `module.manifest.ts`, ADR-022 §3). */
export const DEBIT_NOTE_PERMISSIONS = {
  view: "purchase.debit_note.view",
  create: "purchase.debit_note.create",
  post: "purchase.debit_note.post",
  apply: "purchase.debit_note.apply",
} as const;

export type DebitNotePermissionKey = (typeof DEBIT_NOTE_PERMISSIONS)[keyof typeof DEBIT_NOTE_PERMISSIONS];

export async function requireDebitNotePermission(
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract,
  tenantId: bigint,
  userUuid: string,
  permissionKey: DebitNotePermissionKey,
): Promise<void> {
  const allowed = await authorizationPermissionCheck.hasPermission({ tenantId, userUuid, permissionKey });
  if (!allowed) {
    throw new PermissionDeniedError(userUuid, permissionKey);
  }
}
