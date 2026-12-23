import { z } from "zod";
import { LeadSource, LeadStatus } from "../../../business/crm-types";

export const leadUuidParamSchema = z.object({
  leadUuid: z.string().uuid(),
});

export const listLeadsQuerySchema = z.object({
  companyUuid: z.string().uuid(),
  status: z.nativeEnum(LeadStatus).optional(),
});

export const createLeadRequestSchema = z.object({
  companyUuid: z.string().uuid(),
  fullName: z.string().trim().min(1).max(150),
  organizationName: z.string().trim().max(150).nullable().optional(),
  email: z.string().trim().email().max(150).nullable().optional(),
  phone: z.string().trim().min(1).max(50).nullable().optional(),
  source: z.nativeEnum(LeadSource),
  ownerUserUuid: z.string().uuid().nullable().optional(),
  notes: z.string().nullable().optional(),
});

export const updateLeadRequestSchema = z.object({
  fullName: z.string().trim().min(1).max(150).optional(),
  organizationName: z.string().trim().max(150).nullable().optional(),
  email: z.string().trim().email().max(150).nullable().optional(),
  phone: z.string().trim().min(1).max(50).nullable().optional(),
  source: z.nativeEnum(LeadSource).optional(),
  ownerUserUuid: z.string().uuid().nullable().optional(),
  notes: z.string().nullable().optional(),
});

export const disqualifyLeadRequestSchema = z.object({
  reason: z.string().trim().max(255).nullable().optional(),
});

export const convertLeadRequestSchema = z.object({
  opportunityUuid: z.string().uuid().nullable().optional(),
});
