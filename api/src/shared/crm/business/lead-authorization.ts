import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PermissionDeniedError } from "../domain/errors/crm.errors";

/** Approved Lead permission keys (`permission-matrix.md`, `module.manifest.ts`, ADR-032 §4). */
export const LEAD_PERMISSIONS = {
  view: "crm.lead.view",
  create: "crm.lead.create",
  edit: "crm.lead.edit",
  qualify: "crm.lead.qualify",
  convert: "crm.lead.convert",
} as const;

export type LeadPermissionKey = (typeof LEAD_PERMISSIONS)[keyof typeof LEAD_PERMISSIONS];

export async function requireLeadPermission(
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract,
  tenantId: bigint,
  userUuid: string,
  permissionKey: LeadPermissionKey,
): Promise<void> {
  const allowed = await authorizationPermissionCheck.hasPermission({ tenantId, userUuid, permissionKey });
  if (!allowed) {
    throw new PermissionDeniedError(userUuid, permissionKey);
  }
}
