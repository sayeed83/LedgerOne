// Mirrors api/src/shared/crm/presentation/dto/ for Chapter 74 — Customers (CRM Context, ADR-035).

import type { LeadSource } from "./lead.dto";

export enum CrmCommunicationPreference {
  Email = "EMAIL",
  Phone = "PHONE",
  InPerson = "IN_PERSON",
  WhatsApp = "WHATSAPP",
  Other = "OTHER",
}

export interface CrmCustomerResponseDto {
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
  createdAt: string;
  updatedAt: string;
}

export interface CreateCrmCustomerDto {
  companyUuid: string;
  displayName: string;
  email?: string | null;
  phone?: string | null;
  leadSource?: LeadSource | null;
  communicationPreference?: CrmCommunicationPreference;
  relationshipOwnerUserUuid: string;
  salesCustomerUuid?: string | null;
  notes?: string | null;
}

export interface UpdateCrmCustomerDto {
  displayName?: string;
  email?: string | null;
  phone?: string | null;
  leadSource?: LeadSource | null;
  communicationPreference?: CrmCommunicationPreference;
  notes?: string | null;
}

export interface AssignCrmCustomerOwnerDto {
  relationshipOwnerUserUuid: string;
}

export interface LinkSalesCustomerDto {
  salesCustomerUuid: string | null;
}
