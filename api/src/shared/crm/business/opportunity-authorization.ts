import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PermissionDeniedError } from "../domain/errors/crm.errors";

/** Approved Opportunity permission keys (`permission-matrix.md`, `module.manifest.ts`, ADR-033 §6). */
export const OPPORTUNITY_PERMISSIONS = {
  view: "crm.opportunity.view",
  create: "crm.opportunity.create",
  edit: "crm.opportunity.edit",
  stage: "crm.opportunity.stage",
  close: "crm.opportunity.close",
} as const;

export type OpportunityPermissionKey =
  (typeof OPPORTUNITY_PERMISSIONS)[keyof typeof OPPORTUNITY_PERMISSIONS];

export async function requireOpportunityPermission(
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract,
  tenantId: bigint,
  userUuid: string,
  permissionKey: OpportunityPermissionKey,
): Promise<void> {
  const allowed = await authorizationPermissionCheck.hasPermission({ tenantId, userUuid, permissionKey });
  if (!allowed) {
    throw new PermissionDeniedError(userUuid, permissionKey);
  }
}
