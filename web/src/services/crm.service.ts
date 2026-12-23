import type {
  ActivityResponseDto,
  AssignCrmCustomerOwnerDto,
  CancelActivityDto,
  CompleteActivityDto,
  ConvertLeadDto,
  CreateActivityDto,
  CreateCrmCustomerDto,
  CreateLeadDto,
  CreateOpportunityDto,
  CreateOpportunityFromLeadDto,
  CrmCustomerResponseDto,
  DisqualifyLeadDto,
  LeadResponseDto,
  LeadStatus,
  LinkSalesCustomerDto,
  ListActivitiesFilterDto,
  LoseOpportunityDto,
  OpportunityResponseDto,
  OpportunityStage,
  UpdateActivityDto,
  UpdateCrmCustomerDto,
  UpdateLeadDto,
  UpdateOpportunityDto,
  UpdateOpportunityStageDto,
  WinOpportunityDto,
} from "@ledgerone/shared-types";
import { apiClient } from "./api-client";

interface Envelope<T> {
  data: T;
}

// --- Leads --- (resource-named mount at `/api/v1/leads`, ADR-032)

export async function listLeadsByCompany(
  companyUuid: string,
  status?: LeadStatus,
): Promise<LeadResponseDto[]> {
  const response = await apiClient.get<Envelope<LeadResponseDto[]>>("/leads", {
    params: status ? { companyUuid, status } : { companyUuid },
  });
  return response.data.data;
}

export async function getLead(leadUuid: string): Promise<LeadResponseDto> {
  const response = await apiClient.get<Envelope<LeadResponseDto>>(`/leads/${leadUuid}`);
  return response.data.data;
}

export async function createLead(payload: CreateLeadDto): Promise<LeadResponseDto> {
  const response = await apiClient.post<Envelope<LeadResponseDto>>("/leads", payload);
  return response.data.data;
}

export async function updateLead(leadUuid: string, payload: UpdateLeadDto): Promise<LeadResponseDto> {
  const response = await apiClient.put<Envelope<LeadResponseDto>>(`/leads/${leadUuid}`, payload);
  return response.data.data;
}

export async function contactLead(leadUuid: string): Promise<LeadResponseDto> {
  const response = await apiClient.post<Envelope<LeadResponseDto>>(`/leads/${leadUuid}/contact`);
  return response.data.data;
}

export async function qualifyLead(leadUuid: string): Promise<LeadResponseDto> {
  const response = await apiClient.post<Envelope<LeadResponseDto>>(`/leads/${leadUuid}/qualify`);
  return response.data.data;
}

export async function disqualifyLead(
  leadUuid: string,
  payload: DisqualifyLeadDto = {},
): Promise<LeadResponseDto> {
  const response = await apiClient.post<Envelope<LeadResponseDto>>(`/leads/${leadUuid}/disqualify`, payload);
  return response.data.data;
}

export async function convertLead(
  leadUuid: string,
  payload: ConvertLeadDto = {},
): Promise<LeadResponseDto> {
  const response = await apiClient.post<Envelope<LeadResponseDto>>(`/leads/${leadUuid}/convert`, payload);
  return response.data.data;
}

// --- Opportunities --- (resource-named mount at `/api/v1/opportunities`, ADR-033)

export async function listOpportunitiesByCompany(
  companyUuid: string,
  stage?: OpportunityStage,
): Promise<OpportunityResponseDto[]> {
  const response = await apiClient.get<Envelope<OpportunityResponseDto[]>>("/opportunities", {
    params: stage ? { companyUuid, stage } : { companyUuid },
  });
  return response.data.data;
}

export async function getOpportunity(opportunityUuid: string): Promise<OpportunityResponseDto> {
  const response = await apiClient.get<Envelope<OpportunityResponseDto>>(`/opportunities/${opportunityUuid}`);
  return response.data.data;
}

export async function createOpportunity(payload: CreateOpportunityDto): Promise<OpportunityResponseDto> {
  const response = await apiClient.post<Envelope<OpportunityResponseDto>>("/opportunities", payload);
  return response.data.data;
}

export async function createOpportunityFromLead(
  payload: CreateOpportunityFromLeadDto,
): Promise<OpportunityResponseDto> {
  const response = await apiClient.post<Envelope<OpportunityResponseDto>>("/opportunities/from-lead", payload);
  return response.data.data;
}

export async function updateOpportunity(
  opportunityUuid: string,
  payload: UpdateOpportunityDto,
): Promise<OpportunityResponseDto> {
  const response = await apiClient.put<Envelope<OpportunityResponseDto>>(
    `/opportunities/${opportunityUuid}`,
    payload,
  );
  return response.data.data;
}

export async function updateOpportunityStage(
  opportunityUuid: string,
  payload: UpdateOpportunityStageDto,
): Promise<OpportunityResponseDto> {
  const response = await apiClient.post<Envelope<OpportunityResponseDto>>(
    `/opportunities/${opportunityUuid}/stage`,
    payload,
  );
  return response.data.data;
}

export async function winOpportunity(
  opportunityUuid: string,
  payload: WinOpportunityDto = {},
): Promise<OpportunityResponseDto> {
  const response = await apiClient.post<Envelope<OpportunityResponseDto>>(
    `/opportunities/${opportunityUuid}/win`,
    payload,
  );
  return response.data.data;
}

export async function loseOpportunity(
  opportunityUuid: string,
  payload: LoseOpportunityDto,
): Promise<OpportunityResponseDto> {
  const response = await apiClient.post<Envelope<OpportunityResponseDto>>(
    `/opportunities/${opportunityUuid}/lose`,
    payload,
  );
  return response.data.data;
}

// --- Activities --- (resource-named mount at `/api/v1/activities`, ADR-034)

export async function listActivitiesByCompany(
  companyUuid: string,
  filter: ListActivitiesFilterDto = {},
): Promise<ActivityResponseDto[]> {
  const response = await apiClient.get<Envelope<ActivityResponseDto[]>>("/activities", {
    params: { companyUuid, ...filter },
  });
  return response.data.data;
}

export async function getActivity(activityUuid: string): Promise<ActivityResponseDto> {
  const response = await apiClient.get<Envelope<ActivityResponseDto>>(`/activities/${activityUuid}`);
  return response.data.data;
}

export async function createActivity(payload: CreateActivityDto): Promise<ActivityResponseDto> {
  const response = await apiClient.post<Envelope<ActivityResponseDto>>("/activities", payload);
  return response.data.data;
}

export async function updateActivity(
  activityUuid: string,
  payload: UpdateActivityDto,
): Promise<ActivityResponseDto> {
  const response = await apiClient.put<Envelope<ActivityResponseDto>>(
    `/activities/${activityUuid}`,
    payload,
  );
  return response.data.data;
}

export async function completeActivity(
  activityUuid: string,
  payload: CompleteActivityDto = {},
): Promise<ActivityResponseDto> {
  const response = await apiClient.post<Envelope<ActivityResponseDto>>(
    `/activities/${activityUuid}/complete`,
    payload,
  );
  return response.data.data;
}

export async function cancelActivity(
  activityUuid: string,
  payload: CancelActivityDto = {},
): Promise<ActivityResponseDto> {
  const response = await apiClient.post<Envelope<ActivityResponseDto>>(
    `/activities/${activityUuid}/cancel`,
    payload,
  );
  return response.data.data;
}

// --- CRM Customers --- (resource-named mount at `/api/v1/crm-customers`, ADR-035)

export async function listCrmCustomersByCompany(
  companyUuid: string,
  ownerUserUuid?: string,
): Promise<CrmCustomerResponseDto[]> {
  const response = await apiClient.get<Envelope<CrmCustomerResponseDto[]>>("/crm-customers", {
    params: ownerUserUuid ? { companyUuid, ownerUserUuid } : { companyUuid },
  });
  return response.data.data;
}

export async function getCrmCustomer(crmCustomerUuid: string): Promise<CrmCustomerResponseDto> {
  const response = await apiClient.get<Envelope<CrmCustomerResponseDto>>(`/crm-customers/${crmCustomerUuid}`);
  return response.data.data;
}

export async function createCrmCustomer(payload: CreateCrmCustomerDto): Promise<CrmCustomerResponseDto> {
  const response = await apiClient.post<Envelope<CrmCustomerResponseDto>>("/crm-customers", payload);
  return response.data.data;
}

export async function updateCrmCustomer(
  crmCustomerUuid: string,
  payload: UpdateCrmCustomerDto,
): Promise<CrmCustomerResponseDto> {
  const response = await apiClient.put<Envelope<CrmCustomerResponseDto>>(
    `/crm-customers/${crmCustomerUuid}`,
    payload,
  );
  return response.data.data;
}

export async function assignCrmCustomerOwner(
  crmCustomerUuid: string,
  payload: AssignCrmCustomerOwnerDto,
): Promise<CrmCustomerResponseDto> {
  const response = await apiClient.post<Envelope<CrmCustomerResponseDto>>(
    `/crm-customers/${crmCustomerUuid}/assign-owner`,
    payload,
  );
  return response.data.data;
}

export async function linkSalesCustomer(
  crmCustomerUuid: string,
  payload: LinkSalesCustomerDto,
): Promise<CrmCustomerResponseDto> {
  const response = await apiClient.put<Envelope<CrmCustomerResponseDto>>(
    `/crm-customers/${crmCustomerUuid}/link-sales-customer`,
    payload,
  );
  return response.data.data;
}
