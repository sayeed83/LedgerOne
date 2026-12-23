import { z } from "zod";
import { ActivityStatus, ActivityType } from "../../../business/crm-types";

export const activityResponseSchema = z.object({
  uuid: z.string().uuid(),
  companyUuid: z.string().uuid(),
  parentType: z.enum(["LEAD", "OPPORTUNITY", "CRM_CUSTOMER"]),
  crmCustomerUuid: z.string().uuid().nullable(),
  activityType: z.nativeEnum(ActivityType),
  status: z.nativeEnum(ActivityStatus),
  subject: z.string(),
  activityDate: z.string(),
  assignedUserUuid: z.string().uuid(),
  outcome: z.string().nullable(),
  notes: z.string().nullable(),
  completedAt: z.date().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type ActivityResponse = z.infer<typeof activityResponseSchema>;

interface ActivityLike {
  uuid: string;
  companyUuid: string;
  leadId: bigint | null;
  opportunityId: bigint | null;
  crmCustomerUuid: string | null;
  activityType: ActivityType;
  status: ActivityStatus;
  subject: string;
  activityDate: Date;
  assignedUserUuid: string;
  outcome: string | null;
  notes: string | null;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const isoDate = (date: Date) => date.toISOString().slice(0, 10);

/** Omits internal `id`/`tenantId`/`leadId`/`opportunityId`/audit fields (PK-003). */
export function toActivityResponse(activity: ActivityLike): ActivityResponse {
  const parentType =
    activity.leadId !== null
      ? "LEAD"
      : activity.opportunityId !== null
        ? "OPPORTUNITY"
        : "CRM_CUSTOMER";
  return {
    uuid: activity.uuid,
    companyUuid: activity.companyUuid,
    parentType,
    crmCustomerUuid: activity.crmCustomerUuid,
    activityType: activity.activityType,
    status: activity.status,
    subject: activity.subject,
    activityDate: isoDate(activity.activityDate),
    assignedUserUuid: activity.assignedUserUuid,
    outcome: activity.outcome,
    notes: activity.notes,
    completedAt: activity.completedAt,
    createdAt: activity.createdAt,
    updatedAt: activity.updatedAt,
  };
}
