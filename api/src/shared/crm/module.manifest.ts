// 03_ARCHITECTURE.md Ch.6.7 module manifest for the CRM module
// (`shared/crm/`, mounted by module-registry.ts — ADR-032).
import { ModuleManifest } from "../../common/types/module-manifest.interface";

export const crmManifest: ModuleManifest = {
  name: "CRM",
  description: "Owns pre-qualification Leads and CRM pipeline workflows (Part 9 — CRM).",
  permissions: [
    {
      permissionKey: "crm.lead.view",
      moduleName: "crm",
      resource: "lead",
      action: "VIEW",
      description: "View or list CRM Leads.",
    },
    {
      permissionKey: "crm.lead.create",
      moduleName: "crm",
      resource: "lead",
      action: "CREATE",
      description: "Create a new CRM Lead with mandatory source.",
    },
    {
      permissionKey: "crm.lead.edit",
      moduleName: "crm",
      resource: "lead",
      action: "EDIT",
      description: "Update CRM Lead details and mark initial contact.",
    },
    {
      permissionKey: "crm.lead.qualify",
      moduleName: "crm",
      resource: "lead",
      action: "APPROVE",
      description: "Qualify, re-qualify, or disqualify a CRM Lead.",
    },
    {
      permissionKey: "crm.lead.convert",
      moduleName: "crm",
      resource: "lead",
      action: "APPROVE",
      description: "Convert a Qualified CRM Lead to an Opportunity.",
    },
    {
      permissionKey: "crm.opportunity.view",
      moduleName: "crm",
      resource: "opportunity",
      action: "VIEW",
      description: "View or list CRM Opportunities.",
    },
    {
      permissionKey: "crm.opportunity.create",
      moduleName: "crm",
      resource: "opportunity",
      action: "CREATE",
      description: "Create a CRM Opportunity directly or from a Qualified Lead.",
    },
    {
      permissionKey: "crm.opportunity.edit",
      moduleName: "crm",
      resource: "opportunity",
      action: "EDIT",
      description: "Update open CRM Opportunity details.",
    },
    {
      permissionKey: "crm.opportunity.stage",
      moduleName: "crm",
      resource: "opportunity",
      action: "EDIT",
      description: "Move an open CRM Opportunity across pipeline stages.",
    },
    {
      permissionKey: "crm.opportunity.close",
      moduleName: "crm",
      resource: "opportunity",
      action: "APPROVE",
      description: "Close an open CRM Opportunity as Won or Lost.",
    },
    {
      permissionKey: "crm.activity.view",
      moduleName: "crm",
      resource: "activity",
      action: "VIEW",
      description: "View or list CRM Activities.",
    },
    {
      permissionKey: "crm.activity.create",
      moduleName: "crm",
      resource: "activity",
      action: "CREATE",
      description: "Schedule or retroactively log a CRM Activity.",
    },
    {
      permissionKey: "crm.activity.edit",
      moduleName: "crm",
      resource: "activity",
      action: "EDIT",
      description: "Update a Scheduled CRM Activity.",
    },
    {
      permissionKey: "crm.activity.complete",
      moduleName: "crm",
      resource: "activity",
      action: "APPROVE",
      description: "Complete or cancel a Scheduled CRM Activity.",
    },
    {
      permissionKey: "crm.customer.view",
      moduleName: "crm",
      resource: "customer",
      action: "VIEW",
      description: "View or list CRM-context Customers.",
    },
    {
      permissionKey: "crm.customer.create",
      moduleName: "crm",
      resource: "customer",
      action: "CREATE",
      description: "Create a CRM-context Customer with an assigned relationship owner.",
    },
    {
      permissionKey: "crm.customer.edit",
      moduleName: "crm",
      resource: "customer",
      action: "EDIT",
      description: "Update CRM Customer details or explicit Sales Customer cross-reference.",
    },
    {
      permissionKey: "crm.customer.assign_owner",
      moduleName: "crm",
      resource: "customer",
      action: "APPROVE",
      description: "Reassign a CRM Customer's relationship owner.",
    },
  ],
  publishes: {
    contracts: [],
    events: [],
  },
  consumes: {
    contracts: ["IAuthorizationPermissionCheckContract"],
    events: [],
  },
};

export default crmManifest;
