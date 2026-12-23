import { Activity, CreateActivityProps, UpdateActivityProps } from "../entities/activity.entity";
import { CreateCrmCustomerProps, CrmCustomer, UpdateCrmCustomerProps } from "../entities/crm-customer.entity";
import { CreateLeadProps, Lead, UpdateLeadProps } from "../entities/lead.entity";
import { CreateOpportunityProps, Opportunity, UpdateOpportunityProps } from "../entities/opportunity.entity";
import { ActivityStatus } from "../enums/activity-status.enum";
import { LeadStatus } from "../enums/lead-status.enum";
import { OpportunityStage } from "../enums/opportunity-stage.enum";

export type RepositoryTransaction = unknown;

export interface ListActivitiesFilter {
  status?: ActivityStatus;
  leadId?: bigint;
  opportunityId?: bigint;
  crmCustomerUuid?: string;
}

export interface ICrmRepository {
  createLead(tenantId: bigint, props: CreateLeadProps, tx?: RepositoryTransaction): Promise<Lead>;
  updateLead(tenantId: bigint, uuid: string, props: UpdateLeadProps, tx?: RepositoryTransaction): Promise<Lead>;
  findLeadByUuid(tenantId: bigint, uuid: string): Promise<Lead | null>;
  listLeadsByCompany(tenantId: bigint, companyUuid: string, status?: LeadStatus): Promise<Lead[]>;

  createOpportunity(
    tenantId: bigint,
    props: CreateOpportunityProps,
    tx?: RepositoryTransaction,
  ): Promise<Opportunity>;
  updateOpportunity(
    tenantId: bigint,
    uuid: string,
    props: UpdateOpportunityProps,
    tx?: RepositoryTransaction,
  ): Promise<Opportunity>;
  findOpportunityByUuid(tenantId: bigint, uuid: string): Promise<Opportunity | null>;
  listOpportunitiesByCompany(
    tenantId: bigint,
    companyUuid: string,
    stage?: OpportunityStage,
  ): Promise<Opportunity[]>;

  createActivity(tenantId: bigint, props: CreateActivityProps): Promise<Activity>;
  updateActivity(tenantId: bigint, uuid: string, props: UpdateActivityProps): Promise<Activity>;
  findActivityByUuid(tenantId: bigint, uuid: string): Promise<Activity | null>;
  listActivitiesByCompany(
    tenantId: bigint,
    companyUuid: string,
    filter?: ListActivitiesFilter,
  ): Promise<Activity[]>;

  createCrmCustomer(tenantId: bigint, props: CreateCrmCustomerProps): Promise<CrmCustomer>;
  updateCrmCustomer(tenantId: bigint, uuid: string, props: UpdateCrmCustomerProps): Promise<CrmCustomer>;
  findCrmCustomerByUuid(tenantId: bigint, uuid: string): Promise<CrmCustomer | null>;
  listCrmCustomersByCompany(
    tenantId: bigint,
    companyUuid: string,
    ownerUserUuid?: string,
  ): Promise<CrmCustomer[]>;
}
