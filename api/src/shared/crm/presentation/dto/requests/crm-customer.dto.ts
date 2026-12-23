import { z } from "zod";
import { CrmCommunicationPreference, LeadSource } from "../../../business/crm-types";

export const crmCustomerUuidParamSchema = z.object({
  crmCustomerUuid: z.string().uuid(),
});

export const listCrmCustomersQuerySchema = z.object({
  companyUuid: z.string().uuid(),
  ownerUserUuid: z.string().uuid().optional(),
});

export const createCrmCustomerRequestSchema = z.object({
  companyUuid: z.string().uuid(),
  displayName: z.string().trim().min(1).max(150),
  email: z.string().trim().email().max(150).nullable().optional(),
  phone: z.string().trim().min(1).max(50).nullable().optional(),
  leadSource: z.nativeEnum(LeadSource).nullable().optional(),
  communicationPreference: z.nativeEnum(CrmCommunicationPreference).optional(),
  relationshipOwnerUserUuid: z.string().uuid(),
  salesCustomerUuid: z.string().uuid().nullable().optional(),
  notes: z.string().nullable().optional(),
});

export const updateCrmCustomerRequestSchema = z.object({
  displayName: z.string().trim().min(1).max(150).optional(),
  email: z.string().trim().email().max(150).nullable().optional(),
  phone: z.string().trim().min(1).max(50).nullable().optional(),
  leadSource: z.nativeEnum(LeadSource).nullable().optional(),
  communicationPreference: z.nativeEnum(CrmCommunicationPreference).optional(),
  notes: z.string().nullable().optional(),
});

export const assignCrmCustomerOwnerRequestSchema = z.object({
  relationshipOwnerUserUuid: z.string().uuid(),
});

export const linkSalesCustomerRequestSchema = z.object({
  salesCustomerUuid: z.string().uuid().nullable(),
});
