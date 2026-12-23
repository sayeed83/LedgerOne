import { randomUUID } from "crypto";
import { prisma, PrismaTransactionClient } from "../../../database/client";
import {
  Lead as LeadModel,
  LeadSource as PrismaLeadSource,
  LeadStatus as PrismaLeadStatus,
  Opportunity as OpportunityModel,
  OpportunityLossReason as PrismaOpportunityLossReason,
  OpportunityStage as PrismaOpportunityStage,
  Activity as ActivityModel,
  ActivityStatus as PrismaActivityStatus,
  ActivityType as PrismaActivityType,
  CrmCustomer as CrmCustomerModel,
  CrmCommunicationPreference as PrismaCrmCommunicationPreference,
} from "../../../database/generated/client";
import { Activity, CreateActivityProps, UpdateActivityProps } from "../domain/entities/activity.entity";
import { CreateCrmCustomerProps, CrmCustomer, UpdateCrmCustomerProps } from "../domain/entities/crm-customer.entity";
import { CreateLeadProps, Lead, UpdateLeadProps } from "../domain/entities/lead.entity";
import {
  CreateOpportunityProps,
  Opportunity,
  UpdateOpportunityProps,
} from "../domain/entities/opportunity.entity";
import { ActivityStatus } from "../domain/enums/activity-status.enum";
import { ActivityType } from "../domain/enums/activity-type.enum";
import { CrmCommunicationPreference } from "../domain/enums/crm-communication-preference.enum";
import { LeadSource } from "../domain/enums/lead-source.enum";
import { LeadStatus } from "../domain/enums/lead-status.enum";
import { OpportunityLossReason } from "../domain/enums/opportunity-loss-reason.enum";
import { OpportunityStage } from "../domain/enums/opportunity-stage.enum";
import {
  ActivityNotFoundError,
  CrmCustomerNotFoundError,
  LeadNotFoundError,
  OpportunityNotFoundError,
} from "../domain/errors/crm.errors";
import {
  ICrmRepository,
  ListActivitiesFilter,
  RepositoryTransaction,
} from "../domain/interfaces/crm-repository.interface";

function toLeadDomain(row: LeadModel): Lead {
  return new Lead(
    row.id,
    row.uuid,
    row.tenantId,
    row.companyUuid,
    row.fullName,
    row.organizationName,
    row.email,
    row.phone,
    row.source as unknown as LeadSource,
    row.status as unknown as LeadStatus,
    row.disqualificationReason,
    row.convertedOpportunityUuid,
    row.ownerUserUuid,
    row.notes,
    row.createdAt,
    row.updatedAt,
    row.createdBy,
    row.updatedBy,
    row.deletedAt,
  );
}

function toOpportunityDomain(row: OpportunityModel): Opportunity {
  return new Opportunity(
    row.id,
    row.uuid,
    row.tenantId,
    row.companyUuid,
    row.leadId,
    row.crmCustomerUuid,
    row.title,
    row.currencyUuid,
    row.stage as unknown as OpportunityStage,
    row.estimatedValue.toFixed(),
    row.probabilityPercent.toFixed(),
    row.weightedValue.toFixed(),
    row.expectedCloseDate,
    row.lossReason ? (row.lossReason as unknown as OpportunityLossReason) : null,
    row.lossNotes,
    row.salesQuotationUuid,
    row.salesOrderUuid,
    row.closedAt,
    row.ownerUserUuid,
    row.notes,
    row.createdAt,
    row.updatedAt,
    row.createdBy,
    row.updatedBy,
    row.deletedAt,
  );
}

function toActivityDomain(row: ActivityModel): Activity {
  return new Activity(
    row.id,
    row.uuid,
    row.tenantId,
    row.companyUuid,
    row.leadId,
    row.opportunityId,
    row.crmCustomerUuid,
    row.activityType as unknown as ActivityType,
    row.status as unknown as ActivityStatus,
    row.subject,
    row.activityDate,
    row.assignedUserUuid,
    row.outcome,
    row.notes,
    row.completedAt,
    row.createdAt,
    row.updatedAt,
    row.createdBy,
    row.updatedBy,
    row.deletedAt,
  );
}

function toCrmCustomerDomain(row: CrmCustomerModel): CrmCustomer {
  return new CrmCustomer(
    row.id,
    row.uuid,
    row.tenantId,
    row.companyUuid,
    row.displayName,
    row.email,
    row.phone,
    row.leadSource ? (row.leadSource as unknown as LeadSource) : null,
    row.communicationPreference as unknown as CrmCommunicationPreference,
    row.relationshipOwnerUserUuid,
    row.salesCustomerUuid,
    row.notes,
    row.createdAt,
    row.updatedAt,
    row.createdBy,
    row.updatedBy,
    row.deletedAt,
  );
}

export class PrismaCrmRepository implements ICrmRepository {
  private client(tx?: RepositoryTransaction): PrismaTransactionClient | typeof prisma {
    return (tx as PrismaTransactionClient | undefined) ?? prisma;
  }

  async createLead(tenantId: bigint, props: CreateLeadProps, tx?: RepositoryTransaction): Promise<Lead> {
    const row = await this.client(tx).lead.create({
      data: {
        uuid: randomUUID(),
        tenantId,
        companyUuid: props.companyUuid,
        fullName: props.fullName,
        organizationName: props.organizationName ?? null,
        email: props.email ?? null,
        phone: props.phone ?? null,
        source: props.source as unknown as PrismaLeadSource,
        ownerUserUuid: props.ownerUserUuid ?? null,
        notes: props.notes ?? null,
        createdBy: props.createdBy ?? null,
      },
    });
    return toLeadDomain(row);
  }

  async updateLead(
    tenantId: bigint,
    uuid: string,
    props: UpdateLeadProps,
    tx?: RepositoryTransaction,
  ): Promise<Lead> {
    const client = this.client(tx);
    const { count } = await client.lead.updateMany({
      where: { tenantId, uuid, deletedAt: null },
      data: {
        fullName: props.fullName,
        organizationName: props.organizationName,
        email: props.email,
        phone: props.phone,
        source: props.source as unknown as PrismaLeadSource | undefined,
        status: props.status as unknown as PrismaLeadStatus | undefined,
        disqualificationReason: props.disqualificationReason,
        convertedOpportunityUuid: props.convertedOpportunityUuid,
        ownerUserUuid: props.ownerUserUuid,
        notes: props.notes,
        updatedBy: props.updatedBy ?? undefined,
      },
    });
    if (count === 0) {
      throw new LeadNotFoundError(uuid);
    }
    const row = await client.lead.findFirst({ where: { tenantId, uuid } });
    return toLeadDomain(row as LeadModel);
  }

  async findLeadByUuid(tenantId: bigint, uuid: string): Promise<Lead | null> {
    const row = await prisma.lead.findFirst({
      where: { tenantId, uuid, deletedAt: null },
    });
    return row ? toLeadDomain(row) : null;
  }

  async listLeadsByCompany(tenantId: bigint, companyUuid: string, status?: LeadStatus): Promise<Lead[]> {
    const rows = await prisma.lead.findMany({
      where: {
        tenantId,
        companyUuid,
        deletedAt: null,
        ...(status ? { status: status as unknown as PrismaLeadStatus } : {}),
      },
      orderBy: { createdAt: "desc" },
    });
    return rows.map(toLeadDomain);
  }

  async createOpportunity(
    tenantId: bigint,
    props: CreateOpportunityProps,
    tx?: RepositoryTransaction,
  ): Promise<Opportunity> {
    const row = await this.client(tx).opportunity.create({
      data: {
        uuid: randomUUID(),
        tenantId,
        companyUuid: props.companyUuid,
        leadId: props.leadId ?? null,
        crmCustomerUuid: props.crmCustomerUuid ?? null,
        title: props.title,
        currencyUuid: props.currencyUuid,
        stage: (props.stage ?? OpportunityStage.Qualification) as unknown as PrismaOpportunityStage,
        estimatedValue: props.estimatedValue,
        probabilityPercent: props.probabilityPercent,
        weightedValue: props.weightedValue,
        expectedCloseDate: props.expectedCloseDate,
        ownerUserUuid: props.ownerUserUuid ?? null,
        notes: props.notes ?? null,
        createdBy: props.createdBy ?? null,
      },
    });
    return toOpportunityDomain(row);
  }

  async updateOpportunity(
    tenantId: bigint,
    uuid: string,
    props: UpdateOpportunityProps,
    tx?: RepositoryTransaction,
  ): Promise<Opportunity> {
    const client = this.client(tx);
    const { count } = await client.opportunity.updateMany({
      where: { tenantId, uuid, deletedAt: null },
      data: {
        title: props.title,
        crmCustomerUuid: props.crmCustomerUuid,
        stage: props.stage as unknown as PrismaOpportunityStage | undefined,
        estimatedValue: props.estimatedValue,
        probabilityPercent: props.probabilityPercent,
        weightedValue: props.weightedValue,
        expectedCloseDate: props.expectedCloseDate,
        lossReason: props.lossReason as unknown as PrismaOpportunityLossReason | null | undefined,
        lossNotes: props.lossNotes,
        salesQuotationUuid: props.salesQuotationUuid,
        salesOrderUuid: props.salesOrderUuid,
        closedAt: props.closedAt,
        ownerUserUuid: props.ownerUserUuid,
        notes: props.notes,
        updatedBy: props.updatedBy ?? undefined,
      },
    });
    if (count === 0) {
      throw new OpportunityNotFoundError(uuid);
    }
    const row = await client.opportunity.findFirst({ where: { tenantId, uuid } });
    return toOpportunityDomain(row as OpportunityModel);
  }

  async findOpportunityByUuid(tenantId: bigint, uuid: string): Promise<Opportunity | null> {
    const row = await prisma.opportunity.findFirst({
      where: { tenantId, uuid, deletedAt: null },
    });
    return row ? toOpportunityDomain(row) : null;
  }

  async listOpportunitiesByCompany(
    tenantId: bigint,
    companyUuid: string,
    stage?: OpportunityStage,
  ): Promise<Opportunity[]> {
    const rows = await prisma.opportunity.findMany({
      where: {
        tenantId,
        companyUuid,
        deletedAt: null,
        ...(stage ? { stage: stage as unknown as PrismaOpportunityStage } : {}),
      },
      orderBy: { expectedCloseDate: "asc" },
    });
    return rows.map(toOpportunityDomain);
  }

  async createActivity(tenantId: bigint, props: CreateActivityProps): Promise<Activity> {
    const row = await prisma.activity.create({
      data: {
        uuid: randomUUID(),
        tenantId,
        companyUuid: props.companyUuid,
        leadId: props.leadId ?? null,
        opportunityId: props.opportunityId ?? null,
        crmCustomerUuid: props.crmCustomerUuid ?? null,
        activityType: props.activityType as unknown as PrismaActivityType,
        subject: props.subject,
        activityDate: props.activityDate,
        assignedUserUuid: props.assignedUserUuid,
        notes: props.notes ?? null,
        createdBy: props.createdBy ?? null,
      },
    });
    return toActivityDomain(row);
  }

  async updateActivity(tenantId: bigint, uuid: string, props: UpdateActivityProps): Promise<Activity> {
    const { count } = await prisma.activity.updateMany({
      where: { tenantId, uuid, deletedAt: null },
      data: {
        activityType: props.activityType as unknown as PrismaActivityType | undefined,
        status: props.status as unknown as PrismaActivityStatus | undefined,
        subject: props.subject,
        activityDate: props.activityDate,
        assignedUserUuid: props.assignedUserUuid,
        outcome: props.outcome,
        notes: props.notes,
        completedAt: props.completedAt,
        updatedBy: props.updatedBy ?? undefined,
      },
    });
    if (count === 0) {
      throw new ActivityNotFoundError(uuid);
    }
    const row = await prisma.activity.findFirst({ where: { tenantId, uuid } });
    return toActivityDomain(row as ActivityModel);
  }

  async findActivityByUuid(tenantId: bigint, uuid: string): Promise<Activity | null> {
    const row = await prisma.activity.findFirst({
      where: { tenantId, uuid, deletedAt: null },
    });
    return row ? toActivityDomain(row) : null;
  }

  async listActivitiesByCompany(
    tenantId: bigint,
    companyUuid: string,
    filter?: ListActivitiesFilter,
  ): Promise<Activity[]> {
    const rows = await prisma.activity.findMany({
      where: {
        tenantId,
        companyUuid,
        deletedAt: null,
        ...(filter?.status ? { status: filter.status as unknown as PrismaActivityStatus } : {}),
        ...(filter?.leadId !== undefined ? { leadId: filter.leadId } : {}),
        ...(filter?.opportunityId !== undefined ? { opportunityId: filter.opportunityId } : {}),
        ...(filter?.crmCustomerUuid ? { crmCustomerUuid: filter.crmCustomerUuid } : {}),
      },
      orderBy: { activityDate: "desc" },
    });
    return rows.map(toActivityDomain);
  }

  async createCrmCustomer(tenantId: bigint, props: CreateCrmCustomerProps): Promise<CrmCustomer> {
    const row = await prisma.crmCustomer.create({
      data: {
        uuid: randomUUID(),
        tenantId,
        companyUuid: props.companyUuid,
        displayName: props.displayName,
        email: props.email ?? null,
        phone: props.phone ?? null,
        leadSource: props.leadSource ? (props.leadSource as unknown as PrismaLeadSource) : null,
        communicationPreference: (props.communicationPreference ??
          CrmCommunicationPreference.Email) as unknown as PrismaCrmCommunicationPreference,
        relationshipOwnerUserUuid: props.relationshipOwnerUserUuid,
        salesCustomerUuid: props.salesCustomerUuid ?? null,
        notes: props.notes ?? null,
        createdBy: props.createdBy ?? null,
      },
    });
    return toCrmCustomerDomain(row);
  }

  async updateCrmCustomer(
    tenantId: bigint,
    uuid: string,
    props: UpdateCrmCustomerProps,
  ): Promise<CrmCustomer> {
    const { count } = await prisma.crmCustomer.updateMany({
      where: { tenantId, uuid, deletedAt: null },
      data: {
        displayName: props.displayName,
        email: props.email,
        phone: props.phone,
        leadSource:
          props.leadSource !== undefined
            ? props.leadSource
              ? (props.leadSource as unknown as PrismaLeadSource)
              : null
            : undefined,
        communicationPreference: props.communicationPreference
          ? (props.communicationPreference as unknown as PrismaCrmCommunicationPreference)
          : undefined,
        relationshipOwnerUserUuid: props.relationshipOwnerUserUuid,
        salesCustomerUuid: props.salesCustomerUuid,
        notes: props.notes,
        updatedBy: props.updatedBy ?? undefined,
      },
    });
    if (count === 0) {
      throw new CrmCustomerNotFoundError(uuid);
    }
    const row = await prisma.crmCustomer.findFirst({ where: { tenantId, uuid } });
    return toCrmCustomerDomain(row as CrmCustomerModel);
  }

  async findCrmCustomerByUuid(tenantId: bigint, uuid: string): Promise<CrmCustomer | null> {
    const row = await prisma.crmCustomer.findFirst({
      where: { tenantId, uuid, deletedAt: null },
    });
    return row ? toCrmCustomerDomain(row) : null;
  }

  async listCrmCustomersByCompany(
    tenantId: bigint,
    companyUuid: string,
    ownerUserUuid?: string,
  ): Promise<CrmCustomer[]> {
    const rows = await prisma.crmCustomer.findMany({
      where: {
        tenantId,
        companyUuid,
        deletedAt: null,
        ...(ownerUserUuid ? { relationshipOwnerUserUuid: ownerUserUuid } : {}),
      },
      orderBy: { displayName: "asc" },
    });
    return rows.map(toCrmCustomerDomain);
  }
}
