// Mirrors api/src/shared/crm/presentation/dto/ for Chapter 73 — Activities (ADR-034).

export enum ActivityType {
  Call = "CALL",
  Email = "EMAIL",
  Meeting = "MEETING",
  Task = "TASK",
}

export enum ActivityStatus {
  Scheduled = "SCHEDULED",
  Completed = "COMPLETED",
  Cancelled = "CANCELLED",
}

export type ActivityParentType = "LEAD" | "OPPORTUNITY" | "CRM_CUSTOMER";

export interface ActivityResponseDto {
  uuid: string;
  companyUuid: string;
  parentType: ActivityParentType;
  crmCustomerUuid: string | null;
  activityType: ActivityType;
  status: ActivityStatus;
  subject: string;
  activityDate: string;
  assignedUserUuid: string;
  outcome: string | null;
  notes: string | null;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateActivityDto {
  companyUuid: string;
  leadUuid?: string | null;
  opportunityUuid?: string | null;
  crmCustomerUuid?: string | null;
  activityType: ActivityType;
  subject: string;
  activityDate: string;
  assignedUserUuid: string;
  notes?: string | null;
}

export interface UpdateActivityDto {
  activityType?: ActivityType;
  subject?: string;
  activityDate?: string;
  assignedUserUuid?: string;
  notes?: string | null;
}

export interface CompleteActivityDto {
  outcome?: string | null;
  notes?: string | null;
}

export interface CancelActivityDto {
  notes?: string | null;
}

export interface ListActivitiesFilterDto {
  status?: ActivityStatus;
  leadUuid?: string;
  opportunityUuid?: string;
  crmCustomerUuid?: string;
}
