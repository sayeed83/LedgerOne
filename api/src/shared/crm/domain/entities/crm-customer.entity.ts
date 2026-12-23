import { CrmCommunicationPreference } from "../enums/crm-communication-preference.enum";
import { LeadSource } from "../enums/lead-source.enum";

/** Domain entity for a CRM-context Customer (00_BUSINESS_RULES.md Ch.74, CRC-001–CRC-003, ADR-035). */
export class CrmCustomer {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly companyUuid: string,
    public readonly displayName: string,
    public readonly email: string | null,
    public readonly phone: string | null,
    public readonly leadSource: LeadSource | null,
    public readonly communicationPreference: CrmCommunicationPreference,
    public readonly relationshipOwnerUserUuid: string,
    public readonly salesCustomerUuid: string | null,
    public readonly notes: string | null,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly createdBy: bigint | null,
    public readonly updatedBy: bigint | null,
    public readonly deletedAt: Date | null,
  ) {}
}

export interface CreateCrmCustomerProps {
  companyUuid: string;
  displayName: string;
  email?: string | null;
  phone?: string | null;
  leadSource?: LeadSource | null;
  communicationPreference?: CrmCommunicationPreference;
  relationshipOwnerUserUuid: string;
  salesCustomerUuid?: string | null;
  notes?: string | null;
  createdBy?: bigint | null;
}

export interface UpdateCrmCustomerProps {
  displayName?: string;
  email?: string | null;
  phone?: string | null;
  leadSource?: LeadSource | null;
  communicationPreference?: CrmCommunicationPreference;
  relationshipOwnerUserUuid?: string;
  salesCustomerUuid?: string | null;
  notes?: string | null;
  updatedBy?: bigint | null;
}
