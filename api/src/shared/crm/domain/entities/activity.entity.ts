import { ActivityStatus } from "../enums/activity-status.enum";
import { ActivityType } from "../enums/activity-type.enum";

/** Domain entity for a CRM Activity (00_BUSINESS_RULES.md Ch.73, ACT-001, ACT-002, ADR-034). */
export class Activity {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly companyUuid: string,
    public readonly leadId: bigint | null,
    public readonly opportunityId: bigint | null,
    public readonly crmCustomerUuid: string | null,
    public readonly activityType: ActivityType,
    public readonly status: ActivityStatus,
    public readonly subject: string,
    public readonly activityDate: Date,
    public readonly assignedUserUuid: string,
    public readonly outcome: string | null,
    public readonly notes: string | null,
    public readonly completedAt: Date | null,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly createdBy: bigint | null,
    public readonly updatedBy: bigint | null,
    public readonly deletedAt: Date | null,
  ) {}
}

export interface CreateActivityProps {
  companyUuid: string;
  leadId?: bigint | null;
  opportunityId?: bigint | null;
  crmCustomerUuid?: string | null;
  activityType: ActivityType;
  subject: string;
  activityDate: Date;
  assignedUserUuid: string;
  notes?: string | null;
  createdBy?: bigint | null;
}

export interface UpdateActivityProps {
  activityType?: ActivityType;
  status?: ActivityStatus;
  subject?: string;
  activityDate?: Date;
  assignedUserUuid?: string;
  outcome?: string | null;
  notes?: string | null;
  completedAt?: Date | null;
  updatedBy?: bigint | null;
}
