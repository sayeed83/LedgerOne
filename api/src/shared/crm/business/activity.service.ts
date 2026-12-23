import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { Activity } from "../domain/entities/activity.entity";
import { ActivityStatus } from "../domain/enums/activity-status.enum";
import { ActivityType } from "../domain/enums/activity-type.enum";
import {
  ActivityImmutableError,
  ActivityNotFoundError,
  ActivityValidationError,
  InvalidActivityStatusTransitionError,
  LeadNotFoundError,
  OpportunityNotFoundError,
} from "../domain/errors/crm.errors";
import { ICrmRepository, ListActivitiesFilter } from "../domain/interfaces/crm-repository.interface";
import { ACTIVITY_PERMISSIONS, requireActivityPermission } from "./activity-authorization";

export interface ActivityServiceDeps {
  repository: ICrmRepository;
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
}

function normalizeOptional(value: string | null | undefined): string | null {
  if (value === undefined || value === null) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

/**
 * Logs or schedules a CRM Activity linked to **exactly one** parent
 * (`leadUuid`, `opportunityUuid`, or `crmCustomerUuid`) and assigned to a
 * responsible User (ACT-001, ACT-002). Past dates are permitted (Ch.73.12).
 */
export async function createActivity(
  input: {
    tenantId: bigint;
    userUuid: string;
    companyUuid: string;
    leadUuid?: string | null;
    opportunityUuid?: string | null;
    crmCustomerUuid?: string | null;
    activityType: ActivityType;
    subject: string;
    activityDate: Date;
    assignedUserUuid: string;
    notes?: string | null;
    createdBy?: bigint | null;
  },
  deps: ActivityServiceDeps,
): Promise<Activity> {
  await requireActivityPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    ACTIVITY_PERMISSIONS.create,
  );

  const subject = input.subject.trim();
  if (!subject) {
    throw new ActivityValidationError("Activity subject is required.");
  }
  const assignedUserUuid = input.assignedUserUuid.trim();
  if (!assignedUserUuid) {
    throw new ActivityValidationError("assignedUserUuid is required (ACT-002).");
  }

  const leadUuid = normalizeOptional(input.leadUuid);
  const opportunityUuid = normalizeOptional(input.opportunityUuid);
  const crmCustomerUuid = normalizeOptional(input.crmCustomerUuid);
  const parentCount = [leadUuid, opportunityUuid, crmCustomerUuid].filter(Boolean).length;
  if (parentCount !== 1) {
    throw new ActivityValidationError(
      "Every Activity must be linked to exactly one of: leadUuid, opportunityUuid, or crmCustomerUuid (ACT-001).",
    );
  }

  let leadId: bigint | null = null;
  let opportunityId: bigint | null = null;
  if (leadUuid) {
    const lead = await deps.repository.findLeadByUuid(input.tenantId, leadUuid);
    if (!lead) {
      throw new LeadNotFoundError(leadUuid);
    }
    leadId = lead.id;
  } else if (opportunityUuid) {
    const opportunity = await deps.repository.findOpportunityByUuid(input.tenantId, opportunityUuid);
    if (!opportunity) {
      throw new OpportunityNotFoundError(opportunityUuid);
    }
    opportunityId = opportunity.id;
  }

  return deps.repository.createActivity(input.tenantId, {
    companyUuid: input.companyUuid,
    leadId,
    opportunityId,
    crmCustomerUuid,
    activityType: input.activityType,
    subject,
    activityDate: input.activityDate,
    assignedUserUuid,
    notes: normalizeOptional(input.notes),
    createdBy: input.createdBy ?? null,
  });
}

export async function getActivity(
  input: { tenantId: bigint; userUuid: string; activityUuid: string },
  deps: ActivityServiceDeps,
): Promise<Activity> {
  await requireActivityPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    ACTIVITY_PERMISSIONS.view,
  );
  const activity = await deps.repository.findActivityByUuid(input.tenantId, input.activityUuid);
  if (!activity) {
    throw new ActivityNotFoundError(input.activityUuid);
  }
  return activity;
}

export async function listActivitiesByCompany(
  input: {
    tenantId: bigint;
    userUuid: string;
    companyUuid: string;
    status?: ActivityStatus;
    leadUuid?: string;
    opportunityUuid?: string;
    crmCustomerUuid?: string;
  },
  deps: ActivityServiceDeps,
): Promise<Activity[]> {
  await requireActivityPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    ACTIVITY_PERMISSIONS.view,
  );

  const filter: ListActivitiesFilter = {
    status: input.status,
    crmCustomerUuid: input.crmCustomerUuid,
  };
  if (input.leadUuid) {
    const lead = await deps.repository.findLeadByUuid(input.tenantId, input.leadUuid);
    if (!lead) {
      throw new LeadNotFoundError(input.leadUuid);
    }
    filter.leadId = lead.id;
  }
  if (input.opportunityUuid) {
    const opportunity = await deps.repository.findOpportunityByUuid(input.tenantId, input.opportunityUuid);
    if (!opportunity) {
      throw new OpportunityNotFoundError(input.opportunityUuid);
    }
    filter.opportunityId = opportunity.id;
  }

  return deps.repository.listActivitiesByCompany(input.tenantId, input.companyUuid, filter);
}

export async function updateActivity(
  input: {
    tenantId: bigint;
    userUuid: string;
    activityUuid: string;
    activityType?: ActivityType;
    subject?: string;
    activityDate?: Date;
    assignedUserUuid?: string;
    notes?: string | null;
    updatedBy?: bigint | null;
  },
  deps: ActivityServiceDeps,
): Promise<Activity> {
  await requireActivityPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    ACTIVITY_PERMISSIONS.edit,
  );

  const existing = await deps.repository.findActivityByUuid(input.tenantId, input.activityUuid);
  if (!existing) {
    throw new ActivityNotFoundError(input.activityUuid);
  }
  if (existing.status !== ActivityStatus.Scheduled) {
    throw new ActivityImmutableError(existing.uuid, existing.status);
  }

  const nextSubject = input.subject !== undefined ? input.subject.trim() : existing.subject;
  if (!nextSubject) {
    throw new ActivityValidationError("Activity subject cannot be empty.");
  }
  const nextAssigned =
    input.assignedUserUuid !== undefined ? input.assignedUserUuid.trim() : existing.assignedUserUuid;
  if (!nextAssigned) {
    throw new ActivityValidationError("assignedUserUuid cannot be empty (ACT-002).");
  }

  return deps.repository.updateActivity(input.tenantId, existing.uuid, {
    activityType: input.activityType,
    subject: nextSubject,
    activityDate: input.activityDate,
    assignedUserUuid: nextAssigned,
    notes: input.notes !== undefined ? normalizeOptional(input.notes) : undefined,
    updatedBy: input.updatedBy ?? null,
  });
}

export async function completeActivity(
  input: {
    tenantId: bigint;
    userUuid: string;
    activityUuid: string;
    outcome?: string | null;
    notes?: string | null;
    updatedBy?: bigint | null;
  },
  deps: ActivityServiceDeps,
): Promise<Activity> {
  await requireActivityPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    ACTIVITY_PERMISSIONS.complete,
  );

  const existing = await deps.repository.findActivityByUuid(input.tenantId, input.activityUuid);
  if (!existing) {
    throw new ActivityNotFoundError(input.activityUuid);
  }
  if (existing.status !== ActivityStatus.Scheduled) {
    throw new InvalidActivityStatusTransitionError(existing.status, ActivityStatus.Completed);
  }

  return deps.repository.updateActivity(input.tenantId, existing.uuid, {
    status: ActivityStatus.Completed,
    outcome: input.outcome !== undefined ? normalizeOptional(input.outcome) : existing.outcome,
    notes: input.notes !== undefined ? normalizeOptional(input.notes) : existing.notes,
    completedAt: new Date(),
    updatedBy: input.updatedBy ?? null,
  });
}

export async function cancelActivity(
  input: {
    tenantId: bigint;
    userUuid: string;
    activityUuid: string;
    notes?: string | null;
    updatedBy?: bigint | null;
  },
  deps: ActivityServiceDeps,
): Promise<Activity> {
  await requireActivityPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    ACTIVITY_PERMISSIONS.complete,
  );

  const existing = await deps.repository.findActivityByUuid(input.tenantId, input.activityUuid);
  if (!existing) {
    throw new ActivityNotFoundError(input.activityUuid);
  }
  if (existing.status !== ActivityStatus.Scheduled) {
    throw new InvalidActivityStatusTransitionError(existing.status, ActivityStatus.Cancelled);
  }

  return deps.repository.updateActivity(input.tenantId, existing.uuid, {
    status: ActivityStatus.Cancelled,
    notes: input.notes !== undefined ? normalizeOptional(input.notes) : existing.notes,
    updatedBy: input.updatedBy ?? null,
  });
}
