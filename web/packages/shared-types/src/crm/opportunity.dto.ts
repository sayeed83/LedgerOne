// Mirrors api/src/shared/crm/presentation/dto/ for Chapter 72 — Opportunities (ADR-033).

export enum OpportunityStage {
  Qualification = "QUALIFICATION",
  NeedsAnalysis = "NEEDS_ANALYSIS",
  Proposal = "PROPOSAL",
  Negotiation = "NEGOTIATION",
  Won = "WON",
  Lost = "LOST",
}

export enum OpportunityLossReason {
  Price = "PRICE",
  Competitor = "COMPETITOR",
  Timing = "TIMING",
  NoBudget = "NO_BUDGET",
  NoDecision = "NO_DECISION",
  RequirementsMismatch = "REQUIREMENTS_MISMATCH",
  Other = "OTHER",
}

export interface OpportunityResponseDto {
  uuid: string;
  companyUuid: string;
  crmCustomerUuid: string | null;
  title: string;
  currencyUuid: string;
  stage: OpportunityStage;
  estimatedValue: string;
  probabilityPercent: string;
  weightedValue: string;
  expectedCloseDate: string;
  lossReason: OpportunityLossReason | null;
  lossNotes: string | null;
  salesQuotationUuid: string | null;
  salesOrderUuid: string | null;
  closedAt: string | null;
  ownerUserUuid: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateOpportunityDto {
  companyUuid: string;
  crmCustomerUuid?: string | null;
  title: string;
  currencyUuid: string;
  estimatedValue: string;
  expectedCloseDate: string;
  ownerUserUuid?: string | null;
  notes?: string | null;
}

export interface CreateOpportunityFromLeadDto {
  leadUuid: string;
  title: string;
  currencyUuid: string;
  estimatedValue: string;
  expectedCloseDate: string;
  ownerUserUuid?: string | null;
  notes?: string | null;
}

export interface UpdateOpportunityDto {
  title?: string;
  crmCustomerUuid?: string | null;
  estimatedValue?: string;
  expectedCloseDate?: string;
  ownerUserUuid?: string | null;
  notes?: string | null;
}

export interface UpdateOpportunityStageDto {
  stage: OpportunityStage;
}

export interface WinOpportunityDto {
  salesQuotationUuid?: string | null;
  salesOrderUuid?: string | null;
}

export interface LoseOpportunityDto {
  lossReason: OpportunityLossReason;
  lossNotes?: string | null;
}
