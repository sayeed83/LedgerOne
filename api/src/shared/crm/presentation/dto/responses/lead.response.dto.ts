import { z } from "zod";
import { LeadSource, LeadStatus } from "../../../business/crm-types";

export const leadResponseSchema = z.object({
  uuid: z.string().uuid(),
  companyUuid: z.string().uuid(),
  fullName: z.string(),
  organizationName: z.string().nullable(),
  email: z.string().nullable(),
  phone: z.string().nullable(),
  source: z.nativeEnum(LeadSource),
  status: z.nativeEnum(LeadStatus),
  disqualificationReason: z.string().nullable(),
  convertedOpportunityUuid: z.string().uuid().nullable(),
  ownerUserUuid: z.string().uuid().nullable(),
  notes: z.string().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type LeadResponse = z.infer<typeof leadResponseSchema>;

interface LeadLike {
  uuid: string;
  companyUuid: string;
  fullName: string;
  organizationName: string | null;
  email: string | null;
  phone: string | null;
  source: LeadSource;
  status: LeadStatus;
  disqualificationReason: string | null;
  convertedOpportunityUuid: string | null;
  ownerUserUuid: string | null;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

/** Omits internal `id`/`tenantId`/audit fields (PK-003). */
export function toLeadResponse(lead: LeadLike): LeadResponse {
  return {
    uuid: lead.uuid,
    companyUuid: lead.companyUuid,
    fullName: lead.fullName,
    organizationName: lead.organizationName,
    email: lead.email,
    phone: lead.phone,
    source: lead.source,
    status: lead.status,
    disqualificationReason: lead.disqualificationReason,
    convertedOpportunityUuid: lead.convertedOpportunityUuid,
    ownerUserUuid: lead.ownerUserUuid,
    notes: lead.notes,
    createdAt: lead.createdAt,
    updatedAt: lead.updatedAt,
  };
}
