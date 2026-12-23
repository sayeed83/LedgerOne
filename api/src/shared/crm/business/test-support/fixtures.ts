import type { IAuthorizationPermissionCheckContract } from "../../../authorization/module.manifest";
import { Activity } from "../../domain/entities/activity.entity";
import { CrmCustomer } from "../../domain/entities/crm-customer.entity";
import { Lead } from "../../domain/entities/lead.entity";
import { Opportunity } from "../../domain/entities/opportunity.entity";
import { ActivityStatus } from "../../domain/enums/activity-status.enum";
import { ActivityType } from "../../domain/enums/activity-type.enum";
import { CrmCommunicationPreference } from "../../domain/enums/crm-communication-preference.enum";
import { LeadSource } from "../../domain/enums/lead-source.enum";
import { LeadStatus } from "../../domain/enums/lead-status.enum";
import { OpportunityStage } from "../../domain/enums/opportunity-stage.enum";
import { ICrmRepository } from "../../domain/interfaces/crm-repository.interface";
import { ITransactionRunner } from "../../domain/interfaces/transaction-runner.interface";

export const ACTOR_USER_UUID = "00000000-0000-0000-0000-000000000099";
export const COMPANY_UUID = "00000000-0000-0000-0000-000000000100";
export const CURRENCY_UUID = "00000000-0000-0000-0000-000000000900";
export const LEAD_UUID = "00000000-0000-0000-0000-000000007101";
export const OPPORTUNITY_UUID = "00000000-0000-0000-0000-000000007201";
export const ACTIVITY_UUID = "00000000-0000-0000-0000-000000007301";
export const CRM_CUSTOMER_UUID = "00000000-0000-0000-0000-000000007401";
export const SALES_CUSTOMER_UUID = "00000000-0000-0000-0000-000000004501";
export const SECOND_OWNER_USER_UUID = "00000000-0000-0000-0000-000000000077";
export const SALES_QUOTATION_UUID = "00000000-0000-0000-0000-000000004701";
export const SALES_ORDER_UUID = "00000000-0000-0000-0000-000000004801";

export function createFakeAuthorizationPermissionCheckContract(
  grantedKeys?: readonly string[],
): jest.Mocked<IAuthorizationPermissionCheckContract> {
  return {
    hasPermission: jest.fn(async ({ permissionKey }) =>
      grantedKeys ? grantedKeys.includes(permissionKey) : true,
    ),
  };
}

export function createFakeTransactionRunner(): ITransactionRunner {
  return {
    run: jest.fn(async (fn) => fn("fake-tx")),
  };
}

export function createFakeCrmRepository(): jest.Mocked<ICrmRepository> {
  return {
    createLead: jest.fn(),
    updateLead: jest.fn(),
    findLeadByUuid: jest.fn(),
    listLeadsByCompany: jest.fn(),
    createOpportunity: jest.fn(),
    updateOpportunity: jest.fn(),
    findOpportunityByUuid: jest.fn(),
    listOpportunitiesByCompany: jest.fn(),
    createActivity: jest.fn(),
    updateActivity: jest.fn(),
    findActivityByUuid: jest.fn(),
    listActivitiesByCompany: jest.fn(),
    createCrmCustomer: jest.fn(),
    updateCrmCustomer: jest.fn(),
    findCrmCustomerByUuid: jest.fn(),
    listCrmCustomersByCompany: jest.fn(),
  };
}

export function createCrmDeps(grantedKeys?: readonly string[]) {
  return {
    repository: createFakeCrmRepository(),
    transactionRunner: createFakeTransactionRunner(),
    authorizationPermissionCheck: createFakeAuthorizationPermissionCheckContract(grantedKeys),
  };
}

export function buildLead(overrides: Partial<Lead> = {}): Lead {
  const base = new Lead(
    1n,
    LEAD_UUID,
    1n,
    COMPANY_UUID,
    "Priya Nair",
    "Acme Manufacturing",
    "priya@acme.example",
    "+91-9876543210",
    LeadSource.Website,
    LeadStatus.New,
    null,
    null,
    ACTOR_USER_UUID,
    "Submitted website contact form.",
    new Date("2027-04-01T00:00:00.000Z"),
    new Date("2027-04-01T00:00:00.000Z"),
    null,
    null,
    null,
  );
  return Object.assign(Object.create(Lead.prototype), base, overrides) as Lead;
}

export function futureDate(daysAhead = 30): Date {
  const d = new Date();
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + daysAhead));
}

export function buildOpportunity(overrides: Partial<Opportunity> = {}): Opportunity {
  const base = new Opportunity(
    10n,
    OPPORTUNITY_UUID,
    1n,
    COMPANY_UUID,
    null,
    null,
    "Regional Hardware Store",
    CURRENCY_UUID,
    OpportunityStage.Qualification,
    "50000.0000",
    "10.00",
    "5000.0000",
    futureDate(30),
    null,
    null,
    null,
    null,
    null,
    ACTOR_USER_UUID,
    "Initial pipeline deal.",
    new Date("2027-04-01T00:00:00.000Z"),
    new Date("2027-04-01T00:00:00.000Z"),
    null,
    null,
    null,
  );
  return Object.assign(Object.create(Opportunity.prototype), base, overrides) as Opportunity;
}

export function buildActivity(overrides: Partial<Activity> = {}): Activity {
  const base = new Activity(
    20n,
    ACTIVITY_UUID,
    1n,
    COMPANY_UUID,
    null,
    10n,
    null,
    ActivityType.Call,
    ActivityStatus.Scheduled,
    "Discovery call with Regional Hardware",
    futureDate(5),
    ACTOR_USER_UUID,
    null,
    "Discuss pricing and delivery timeline.",
    null,
    new Date("2027-04-01T00:00:00.000Z"),
    new Date("2027-04-01T00:00:00.000Z"),
    null,
    null,
    null,
  );
  return Object.assign(Object.create(Activity.prototype), base, overrides) as Activity;
}

export function buildCrmCustomer(overrides: Partial<CrmCustomer> = {}): CrmCustomer {
  const base = new CrmCustomer(
    30n,
    CRM_CUSTOMER_UUID,
    1n,
    COMPANY_UUID,
    "Regional Hardware Store",
    "contact@regionalhardware.example",
    "+91-9876543211",
    LeadSource.Website,
    CrmCommunicationPreference.Email,
    ACTOR_USER_UUID,
    null,
    "Key relationship account.",
    new Date("2027-04-01T00:00:00.000Z"),
    new Date("2027-04-01T00:00:00.000Z"),
    null,
    null,
    null,
  );
  return Object.assign(Object.create(CrmCustomer.prototype), base, overrides) as CrmCustomer;
}
