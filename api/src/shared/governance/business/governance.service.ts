import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { BusinessLocationType } from "../domain/enums/governance.enums";
import { GovernanceError } from "../domain/entities/governance.types";
import { GovernanceRepository } from "../repository/governance.repository";

export const GOVERNANCE_PERMISSIONS = {
  timezoneManage: "governance.timezone.manage",
  locationView: "governance.location.view",
  locationManage: "governance.location.manage",
  approvalView: "governance.approval.view",
  approvalManage: "governance.approval.manage",
  delegationManage: "governance.delegation.manage",
} as const;

export interface GovernanceDeps {
  repository: GovernanceRepository;
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
}

function isValidIanaZone(zone: string): boolean {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

async function requirePerm(deps: GovernanceDeps, tenantId: bigint, userUuid: string, key: string) {
  const ok = await deps.authorizationPermissionCheck.hasPermission({ tenantId, userUuid, permissionKey: key });
  if (!ok) throw new GovernanceError(403, "GOV_PERMISSION_DENIED", `User lacks permission '${key}'.`);
}

export async function listTimeZones(tenantId: bigint, userUuid: string, companyUuid: string | undefined, deps: GovernanceDeps) {
  await requirePerm(deps, tenantId, userUuid, GOVERNANCE_PERMISSIONS.timezoneManage);
  return deps.repository.listTimeZones(tenantId, companyUuid);
}

export async function createTimeZone(
  tenantId: bigint,
  userUuid: string,
  input: { companyUuid?: string | null; branchUuid?: string | null; ianaZone: string; isDefault?: boolean },
  deps: GovernanceDeps,
) {
  await requirePerm(deps, tenantId, userUuid, GOVERNANCE_PERMISSIONS.timezoneManage);
  if (!isValidIanaZone(input.ianaZone)) {
    throw new GovernanceError(422, "GOV_INVALID_TIMEZONE", `Invalid IANA time zone '${input.ianaZone}' (TZ-001).`);
  }
  return deps.repository.createTimeZone(tenantId, { ...input, isDefault: input.isDefault ?? false });
}

export async function listBusinessLocations(tenantId: bigint, userUuid: string, companyUuid: string, deps: GovernanceDeps) {
  await requirePerm(deps, tenantId, userUuid, GOVERNANCE_PERMISSIONS.locationView);
  return deps.repository.listLocations(tenantId, companyUuid);
}

export async function createBusinessLocation(
  tenantId: bigint,
  userUuid: string,
  input: {
    companyUuid: string;
    branchUuid?: string | null;
    name: string;
    locationType: BusinessLocationType;
    addressLine1: string;
    addressLine2?: string | null;
    city?: string | null;
    region?: string | null;
    postalCode?: string | null;
    countryCode: string;
    defaultTaxGroupUuid?: string | null;
  },
  deps: GovernanceDeps,
) {
  await requirePerm(deps, tenantId, userUuid, GOVERNANCE_PERMISSIONS.locationManage);
  return deps.repository.createLocation(tenantId, { ...input, countryCode: input.countryCode.toUpperCase() });
}

export async function listApprovalWorkflows(tenantId: bigint, userUuid: string, companyUuid: string, deps: GovernanceDeps) {
  await requirePerm(deps, tenantId, userUuid, GOVERNANCE_PERMISSIONS.approvalView);
  return deps.repository.listWorkflows(tenantId, companyUuid);
}

export async function createApprovalWorkflow(
  tenantId: bigint,
  userUuid: string,
  input: { companyUuid: string; entityType: string; name: string; thresholdAmount: string; approverRole: string },
  deps: GovernanceDeps,
) {
  await requirePerm(deps, tenantId, userUuid, GOVERNANCE_PERMISSIONS.approvalManage);
  return deps.repository.createWorkflow(tenantId, input);
}

export async function listApprovalRequests(tenantId: bigint, userUuid: string, companyUuid: string, deps: GovernanceDeps) {
  await requirePerm(deps, tenantId, userUuid, GOVERNANCE_PERMISSIONS.approvalView);
  return deps.repository.listRequests(tenantId, companyUuid);
}

export async function submitApprovalRequest(
  tenantId: bigint,
  userUuid: string,
  input: { companyUuid: string; workflowUuid: string; entityType: string; entityUuid: string; amount: string },
  deps: GovernanceDeps,
) {
  await requirePerm(deps, tenantId, userUuid, GOVERNANCE_PERMISSIONS.approvalView);
  return deps.repository.createRequest(tenantId, { ...input, submitterUserUuid: userUuid });
}

export async function decideApprovalRequest(
  tenantId: bigint,
  userUuid: string,
  requestUuid: string,
  decision: "APPROVE" | "REJECT",
  decisionNotes: string | null | undefined,
  deps: GovernanceDeps,
) {
  await requirePerm(deps, tenantId, userUuid, GOVERNANCE_PERMISSIONS.approvalManage);
  return deps.repository.decideRequest(tenantId, requestUuid, userUuid, decision, decisionNotes);
}

export async function listDelegations(tenantId: bigint, userUuid: string, companyUuid: string, deps: GovernanceDeps) {
  await requirePerm(deps, tenantId, userUuid, GOVERNANCE_PERMISSIONS.delegationManage);
  return deps.repository.listDelegations(tenantId, companyUuid);
}

export async function createDelegation(
  tenantId: bigint,
  userUuid: string,
  input: { companyUuid: string; delegateUserUuid: string; scope: string; startDate: Date; endDate: Date; reason?: string | null },
  deps: GovernanceDeps,
) {
  await requirePerm(deps, tenantId, userUuid, GOVERNANCE_PERMISSIONS.delegationManage);
  if (input.delegateUserUuid === userUuid) {
    throw new GovernanceError(422, "GOV_SELF_DELEGATION", "A user cannot delegate authority to themselves (Ch.14).");
  }
  if (input.endDate.getTime() < input.startDate.getTime()) {
    throw new GovernanceError(422, "GOV_INVALID_DATE_RANGE", "Delegation endDate must be on or after startDate.");
  }
  return deps.repository.createDelegation(tenantId, { ...input, delegatorUserUuid: userUuid });
}

export async function revokeDelegation(tenantId: bigint, userUuid: string, uuid: string, deps: GovernanceDeps) {
  await requirePerm(deps, tenantId, userUuid, GOVERNANCE_PERMISSIONS.delegationManage);
  return deps.repository.deactivateDelegation(tenantId, uuid);
}
