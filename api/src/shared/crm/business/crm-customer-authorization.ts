import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PermissionDeniedError } from "../domain/errors/crm.errors";

/** Approved CRM Customer permission keys (`permission-matrix.md`, `module.manifest.ts`, ADR-035 §4). */
export const CRM_CUSTOMER_PERMISSIONS = {
  view: "crm.customer.view",
  create: "crm.customer.create",
  edit: "crm.customer.edit",
  assignOwner: "crm.customer.assign_owner",
} as const;

export type CrmCustomerPermissionKey =
  (typeof CRM_CUSTOMER_PERMISSIONS)[keyof typeof CRM_CUSTOMER_PERMISSIONS];

export async function requireCrmCustomerPermission(
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract,
  tenantId: bigint,
  userUuid: string,
  permissionKey: CrmCustomerPermissionKey,
): Promise<void> {
  const allowed = await authorizationPermissionCheck.hasPermission({ tenantId, userUuid, permissionKey });
  if (!allowed) {
    throw new PermissionDeniedError(userUuid, permissionKey);
  }
}
