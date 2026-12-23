// Mirrors api/src/shared/crm/presentation/dto/ for Chapter 71 — Leads (ADR-032).

export enum LeadSource {
  Website = "WEBSITE",
  Referral = "REFERRAL",
  TradeShow = "TRADE_SHOW",
  ColdOutreach = "COLD_OUTREACH",
  Partner = "PARTNER",
  SocialMedia = "SOCIAL_MEDIA",
  Other = "OTHER",
}

export enum LeadStatus {
  New = "NEW",
  Contacted = "CONTACTED",
  Qualified = "QUALIFIED",
  Disqualified = "DISQUALIFIED",
  Converted = "CONVERTED",
}

export interface LeadResponseDto {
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
  createdAt: string;
  updatedAt: string;
}

export interface CreateLeadDto {
  companyUuid: string;
  fullName: string;
  organizationName?: string | null;
  email?: string | null;
  phone?: string | null;
  source: LeadSource;
  ownerUserUuid?: string | null;
  notes?: string | null;
}

export interface UpdateLeadDto {
  fullName?: string;
  organizationName?: string | null;
  email?: string | null;
  phone?: string | null;
  source?: LeadSource;
  ownerUserUuid?: string | null;
  notes?: string | null;
}

export interface DisqualifyLeadDto {
  reason?: string | null;
}

export interface ConvertLeadDto {
  opportunityUuid?: string | null;
}
