import { LeadSource } from "../enums/lead-source.enum";
import { LeadStatus } from "../enums/lead-status.enum";

/** Domain entity for a CRM Lead (00_BUSINESS_RULES.md Ch.71, ADR-032). */
export class Lead {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly companyUuid: string,
    public readonly fullName: string,
    public readonly organizationName: string | null,
    public readonly email: string | null,
    public readonly phone: string | null,
    public readonly source: LeadSource,
    public readonly status: LeadStatus,
    public readonly disqualificationReason: string | null,
    public readonly convertedOpportunityUuid: string | null,
    public readonly ownerUserUuid: string | null,
    public readonly notes: string | null,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly createdBy: bigint | null,
    public readonly updatedBy: bigint | null,
    public readonly deletedAt: Date | null,
  ) {}
}

export interface CreateLeadProps {
  companyUuid: string;
  fullName: string;
  organizationName?: string | null;
  email?: string | null;
  phone?: string | null;
  source: LeadSource;
  ownerUserUuid?: string | null;
  notes?: string | null;
  createdBy?: bigint | null;
}

export interface UpdateLeadProps {
  fullName?: string;
  organizationName?: string | null;
  email?: string | null;
  phone?: string | null;
  source?: LeadSource;
  status?: LeadStatus;
  disqualificationReason?: string | null;
  convertedOpportunityUuid?: string | null;
  ownerUserUuid?: string | null;
  notes?: string | null;
  updatedBy?: bigint | null;
}
