import { Router } from "express";
import { createPermissionMiddleware } from "../../common/middleware/permission.middleware";
import { CrmDependencies, createCrmDependencies } from "./business/crm.composition";
import { LEAD_PERMISSIONS } from "./business/lead-authorization";
import { OPPORTUNITY_PERMISSIONS } from "./business/opportunity-authorization";
import { ACTIVITY_PERMISSIONS } from "./business/activity-authorization";
import { CRM_CUSTOMER_PERMISSIONS } from "./business/crm-customer-authorization";
import {
  assignCrmCustomerOwnerController,
  createCrmCustomerController,
  getCrmCustomerController,
  linkSalesCustomerController,
  listCrmCustomersController,
  updateCrmCustomerController,
} from "./presentation/controllers/v1/crm-customer.controller";
import {
  cancelActivityController,
  completeActivityController,
  createActivityController,
  getActivityController,
  listActivitiesController,
  updateActivityController,
} from "./presentation/controllers/v1/activity.controller";
import {
  contactLeadController,
  convertLeadController,
  createLeadController,
  disqualifyLeadController,
  getLeadController,
  listLeadsController,
  qualifyLeadController,
  updateLeadController,
} from "./presentation/controllers/v1/lead.controller";
import {
  createOpportunityController,
  createOpportunityFromLeadController,
  getOpportunityController,
  listOpportunitiesController,
  loseOpportunityController,
  updateOpportunityController,
  updateOpportunityStageController,
  winOpportunityController,
} from "./presentation/controllers/v1/opportunity.controller";

/** Resource-named router for Leads (Ch.71, ADR-032 — mounted at `/api/v1/leads`). No DELETE route (LED-003). */
export function createLeadRouter(deps: CrmDependencies): Router {
  const router = Router();
  const checker = deps.authorizationPermissionCheck;

  router.get("/", createPermissionMiddleware(LEAD_PERMISSIONS.view, checker), listLeadsController(deps));
  router.post("/", createPermissionMiddleware(LEAD_PERMISSIONS.create, checker), createLeadController(deps));
  router.get("/:leadUuid", createPermissionMiddleware(LEAD_PERMISSIONS.view, checker), getLeadController(deps));
  router.put("/:leadUuid", createPermissionMiddleware(LEAD_PERMISSIONS.edit, checker), updateLeadController(deps));
  router.post("/:leadUuid/contact", createPermissionMiddleware(LEAD_PERMISSIONS.edit, checker), contactLeadController(deps));
  router.post("/:leadUuid/qualify", createPermissionMiddleware(LEAD_PERMISSIONS.qualify, checker), qualifyLeadController(deps));
  router.post("/:leadUuid/disqualify", createPermissionMiddleware(LEAD_PERMISSIONS.qualify, checker), disqualifyLeadController(deps));
  router.post("/:leadUuid/convert", createPermissionMiddleware(LEAD_PERMISSIONS.convert, checker), convertLeadController(deps));

  return router;
}

export function createDefaultLeadRouter(): Router {
  return createLeadRouter(createCrmDependencies());
}

/** Resource-named router for Opportunities (Ch.72, ADR-033 — mounted at `/api/v1/opportunities`). Static `/from-lead` precedes `/:opportunityUuid`. */
export function createOpportunityRouter(deps: CrmDependencies): Router {
  const router = Router();
  const checker = deps.authorizationPermissionCheck;

  router.get("/", createPermissionMiddleware(OPPORTUNITY_PERMISSIONS.view, checker), listOpportunitiesController(deps));
  router.post("/", createPermissionMiddleware(OPPORTUNITY_PERMISSIONS.create, checker), createOpportunityController(deps));
  router.post("/from-lead", createPermissionMiddleware(OPPORTUNITY_PERMISSIONS.create, checker), createOpportunityFromLeadController(deps));
  router.get("/:opportunityUuid", createPermissionMiddleware(OPPORTUNITY_PERMISSIONS.view, checker), getOpportunityController(deps));
  router.put("/:opportunityUuid", createPermissionMiddleware(OPPORTUNITY_PERMISSIONS.edit, checker), updateOpportunityController(deps));
  router.post("/:opportunityUuid/stage", createPermissionMiddleware(OPPORTUNITY_PERMISSIONS.stage, checker), updateOpportunityStageController(deps));
  router.post("/:opportunityUuid/win", createPermissionMiddleware(OPPORTUNITY_PERMISSIONS.close, checker), winOpportunityController(deps));
  router.post("/:opportunityUuid/lose", createPermissionMiddleware(OPPORTUNITY_PERMISSIONS.close, checker), loseOpportunityController(deps));

  return router;
}

export function createDefaultOpportunityRouter(): Router {
  return createOpportunityRouter(createCrmDependencies());
}

/** Resource-named router for Activities (Ch.73, ADR-034 — mounted at `/api/v1/activities`). */
export function createActivityRouter(deps: CrmDependencies): Router {
  const router = Router();
  const checker = deps.authorizationPermissionCheck;

  router.get("/", createPermissionMiddleware(ACTIVITY_PERMISSIONS.view, checker), listActivitiesController(deps));
  router.post("/", createPermissionMiddleware(ACTIVITY_PERMISSIONS.create, checker), createActivityController(deps));
  router.get("/:activityUuid", createPermissionMiddleware(ACTIVITY_PERMISSIONS.view, checker), getActivityController(deps));
  router.put("/:activityUuid", createPermissionMiddleware(ACTIVITY_PERMISSIONS.edit, checker), updateActivityController(deps));
  router.post("/:activityUuid/complete", createPermissionMiddleware(ACTIVITY_PERMISSIONS.complete, checker), completeActivityController(deps));
  router.post("/:activityUuid/cancel", createPermissionMiddleware(ACTIVITY_PERMISSIONS.complete, checker), cancelActivityController(deps));

  return router;
}

export function createDefaultActivityRouter(): Router {
  return createActivityRouter(createCrmDependencies());
}

/** Resource-named router for CRM Customers (Ch.74, ADR-035 — mounted at `/api/v1/crm-customers`). Distinct from Sales `/api/v1/customers` (CRC-001). */
export function createCrmCustomerRouter(deps: CrmDependencies): Router {
  const router = Router();
  const checker = deps.authorizationPermissionCheck;

  router.get("/", createPermissionMiddleware(CRM_CUSTOMER_PERMISSIONS.view, checker), listCrmCustomersController(deps));
  router.post("/", createPermissionMiddleware(CRM_CUSTOMER_PERMISSIONS.create, checker), createCrmCustomerController(deps));
  router.get("/:crmCustomerUuid", createPermissionMiddleware(CRM_CUSTOMER_PERMISSIONS.view, checker), getCrmCustomerController(deps));
  router.put("/:crmCustomerUuid", createPermissionMiddleware(CRM_CUSTOMER_PERMISSIONS.edit, checker), updateCrmCustomerController(deps));
  router.post("/:crmCustomerUuid/assign-owner", createPermissionMiddleware(CRM_CUSTOMER_PERMISSIONS.assignOwner, checker), assignCrmCustomerOwnerController(deps));
  router.put("/:crmCustomerUuid/link-sales-customer", createPermissionMiddleware(CRM_CUSTOMER_PERMISSIONS.edit, checker), linkSalesCustomerController(deps));

  return router;
}

export function createDefaultCrmCustomerRouter(): Router {
  return createCrmCustomerRouter(createCrmDependencies());
}
