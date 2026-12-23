import { z } from "zod";
import { CrmCommunicationPreference, LeadSource } from "../../../business/crm-types";

export const crmCustomerResponseSchema = z.object({
  uuid: z.string().uuid(),
  companyUuid: z.string().uuid(),
  displayName: z.string(),
  email: z.string().nullable(),
  phone: z.string().nullable(),
  leadSource: z.nativeEnum(LeadSource).nullable(),
  communicationPreference: z.nativeEnum(CrmCommunicationPreference),
  relationshipOwnerUserUuid: z.string().uuid(),
  salesCustomerUuid: z.string().uuid().nullable(),
  notes: z.string().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
});

export type CrmCustomerResponse = z.infer<typeof crmCustomerResponseSchema>;

interface CrmCustomerLike {
  uuid: string;
  companyUuid: string;
  displayName: string;
  email: string | null;
  phone: string | null;
  leadSource: LeadSource | null;
  communicationPreference: CrmCommunicationPreference;
  relationshipOwnerUserUuid: string;
  salesCustomerUuid: string | null;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

/** Omits internal `id`/`tenantId`/audit fields (PK-003). */
export function toCrmCustomerResponse(customer: CrmCustomerLike): CrmCustomerResponse {
  return {
    uuid: customer.uuid,
    companyUuid: customer.companyUuid,
    displayName: customer.displayName,
    email: customer.email,
    phone: customer.phone,
    leadSource: customer.leadSource,
    communicationPreference: customer.communicationPreference,
    relationshipOwnerUserUuid: customer.relationshipOwnerUserUuid,
    salesCustomerUuid: customer.salesCustomerUuid,
    notes: customer.notes,
    createdAt: customer.createdAt,
    updatedAt: customer.updatedAt,
  };
}
