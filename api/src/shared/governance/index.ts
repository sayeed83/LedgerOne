import { Request, Response, Router } from "express";
import { z } from "zod";
import { createAuthorizationPermissionCheckContract } from "../authorization/module.manifest";
import { createPermissionMiddleware } from "../../common/middleware/permission.middleware";
import {
  GOVERNANCE_PERMISSIONS,
  GovernanceDeps,
  createApprovalWorkflow,
  createBusinessLocation,
  createDelegation,
  createTimeZone,
  decideApprovalRequest,
  listApprovalRequests,
  listApprovalWorkflows,
  listBusinessLocations,
  listDelegations,
  listTimeZones,
  revokeDelegation,
  submitApprovalRequest,
} from "./business/governance.service";
import { BusinessLocationType } from "./domain/enums/governance.enums";
import { GovernanceError } from "./domain/entities/governance.types";
import { GovernanceRepository } from "./repository/governance.repository";

function createDefaultDeps(): GovernanceDeps {
  return {
    repository: new GovernanceRepository(),
    authorizationPermissionCheck: createAuthorizationPermissionCheckContract(),
  };
}

function wrap(handler: (req: Request, res: Response) => Promise<void>) {
  return async (req: Request, res: Response) => {
    try {
      if (!req.user?.userUuid || req.tenantId === undefined) {
        res.status(401).json({ error: { code: "AUTH_UNAUTHORIZED", message: "Authentication required." } });
        return;
      }
      await handler(req, res);
    } catch (e) {
      if (e instanceof GovernanceError) {
        res.status(e.status).json({ error: { code: e.code, message: e.message } });
        return;
      }
      console.error("Unhandled Governance error:", e);
      res.status(500).json({ error: { code: "INTERNAL_SERVER_ERROR", message: "Unexpected error." } });
    }
  };
}

const companyQ = z.object({ companyUuid: z.string().uuid() });

export function createTimeZoneRouter(deps = createDefaultDeps()): Router {
  const r = Router();
  const c = deps.authorizationPermissionCheck;
  r.get("/", createPermissionMiddleware(GOVERNANCE_PERMISSIONS.timezoneManage, c), wrap(async (req, res) => {
    const q = z.object({ companyUuid: z.string().uuid().optional() }).parse(req.query);
    const items = await listTimeZones(req.tenantId!, req.user!.userUuid, q.companyUuid, deps);
    res.json({ data: items.map((i) => ({ uuid: i.uuid, companyUuid: i.companyUuid, branchUuid: i.branchUuid, ianaZone: i.ianaZone, isDefault: i.isDefault, createdAt: i.createdAt.toISOString(), updatedAt: i.updatedAt.toISOString() })) });
  }));
  r.post("/", createPermissionMiddleware(GOVERNANCE_PERMISSIONS.timezoneManage, c), wrap(async (req, res) => {
    const b = z.object({ companyUuid: z.string().uuid().nullable().optional(), branchUuid: z.string().uuid().nullable().optional(), ianaZone: z.string().min(1).max(80), isDefault: z.boolean().optional() }).safeParse(req.body);
    if (!b.success) { res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "Invalid request.", details: b.error.issues } }); return; }
    const i = await createTimeZone(req.tenantId!, req.user!.userUuid, b.data, deps);
    res.status(201).json({ data: { uuid: i.uuid, companyUuid: i.companyUuid, branchUuid: i.branchUuid, ianaZone: i.ianaZone, isDefault: i.isDefault, createdAt: i.createdAt.toISOString(), updatedAt: i.updatedAt.toISOString() } });
  }));
  return r;
}

export function createBusinessLocationRouter(deps = createDefaultDeps()): Router {
  const r = Router();
  const c = deps.authorizationPermissionCheck;
  r.get("/", createPermissionMiddleware(GOVERNANCE_PERMISSIONS.locationView, c), wrap(async (req, res) => {
    const q = companyQ.safeParse(req.query);
    if (!q.success) { res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "companyUuid required." } }); return; }
    const items = await listBusinessLocations(req.tenantId!, req.user!.userUuid, q.data.companyUuid, deps);
    res.json({ data: items.map((i) => ({ uuid: i.uuid, companyUuid: i.companyUuid, branchUuid: i.branchUuid, name: i.name, locationType: i.locationType, addressLine1: i.addressLine1, addressLine2: i.addressLine2, city: i.city, region: i.region, postalCode: i.postalCode, countryCode: i.countryCode, defaultTaxGroupUuid: i.defaultTaxGroupUuid, isActive: i.isActive, createdAt: i.createdAt.toISOString() })) });
  }));
  r.post("/", createPermissionMiddleware(GOVERNANCE_PERMISSIONS.locationManage, c), wrap(async (req, res) => {
    const b = z.object({ companyUuid: z.string().uuid(), branchUuid: z.string().uuid().nullable().optional(), name: z.string().min(1).max(120), locationType: z.nativeEnum(BusinessLocationType), addressLine1: z.string().min(1).max(255), addressLine2: z.string().max(255).nullable().optional(), city: z.string().max(120).nullable().optional(), region: z.string().max(120).nullable().optional(), postalCode: z.string().max(20).nullable().optional(), countryCode: z.string().length(2), defaultTaxGroupUuid: z.string().uuid().nullable().optional() }).safeParse(req.body);
    if (!b.success) { res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "Invalid request.", details: b.error.issues } }); return; }
    const i = await createBusinessLocation(req.tenantId!, req.user!.userUuid, b.data, deps);
    res.status(201).json({ data: { uuid: i.uuid, companyUuid: i.companyUuid, branchUuid: i.branchUuid, name: i.name, locationType: i.locationType, addressLine1: i.addressLine1, addressLine2: i.addressLine2, city: i.city, region: i.region, postalCode: i.postalCode, countryCode: i.countryCode, defaultTaxGroupUuid: i.defaultTaxGroupUuid, isActive: i.isActive, createdAt: i.createdAt.toISOString() } });
  }));
  return r;
}

export function createApprovalWorkflowRouter(deps = createDefaultDeps()): Router {
  const r = Router();
  const c = deps.authorizationPermissionCheck;
  r.get("/", createPermissionMiddleware(GOVERNANCE_PERMISSIONS.approvalView, c), wrap(async (req, res) => {
    const q = companyQ.safeParse(req.query);
    if (!q.success) { res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "companyUuid required." } }); return; }
    const items = await listApprovalWorkflows(req.tenantId!, req.user!.userUuid, q.data.companyUuid, deps);
    res.json({ data: items.map((i) => ({ uuid: i.uuid, companyUuid: i.companyUuid, entityType: i.entityType, name: i.name, thresholdAmount: i.thresholdAmount.toFixed(4), approverRole: i.approverRole, isActive: i.isActive })) });
  }));
  r.post("/", createPermissionMiddleware(GOVERNANCE_PERMISSIONS.approvalManage, c), wrap(async (req, res) => {
    const b = z.object({ companyUuid: z.string().uuid(), entityType: z.string().min(1).max(80), name: z.string().min(1).max(120), thresholdAmount: z.string().regex(/^\d+(\.\d{1,4})?$/), approverRole: z.string().min(1).max(80) }).safeParse(req.body);
    if (!b.success) { res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "Invalid request.", details: b.error.issues } }); return; }
    const i = await createApprovalWorkflow(req.tenantId!, req.user!.userUuid, b.data, deps);
    res.status(201).json({ data: { uuid: i.uuid, companyUuid: i.companyUuid, entityType: i.entityType, name: i.name, thresholdAmount: i.thresholdAmount.toFixed(4), approverRole: i.approverRole, isActive: i.isActive } });
  }));
  r.get("/requests", createPermissionMiddleware(GOVERNANCE_PERMISSIONS.approvalView, c), wrap(async (req, res) => {
    const q = companyQ.safeParse(req.query);
    if (!q.success) { res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "companyUuid required." } }); return; }
    const items = await listApprovalRequests(req.tenantId!, req.user!.userUuid, q.data.companyUuid, deps);
    res.json({ data: items.map((i) => ({ uuid: i.uuid, companyUuid: i.companyUuid, workflowUuid: i.workflow.uuid, entityType: i.entityType, entityUuid: i.entityUuid, amount: i.amount.toFixed(4), status: i.status, submitterUserUuid: i.submitterUserUuid, approverUserUuid: i.approverUserUuid, decisionNotes: i.decisionNotes, decidedAt: i.decidedAt?.toISOString() ?? null, createdAt: i.createdAt.toISOString() })) });
  }));
  r.post("/requests", createPermissionMiddleware(GOVERNANCE_PERMISSIONS.approvalView, c), wrap(async (req, res) => {
    const b = z.object({ companyUuid: z.string().uuid(), workflowUuid: z.string().uuid(), entityType: z.string().min(1).max(80), entityUuid: z.string().uuid(), amount: z.string().regex(/^\d+(\.\d{1,4})?$/) }).safeParse(req.body);
    if (!b.success) { res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "Invalid request.", details: b.error.issues } }); return; }
    const i = await submitApprovalRequest(req.tenantId!, req.user!.userUuid, b.data, deps);
    res.status(201).json({ data: { uuid: i.uuid, companyUuid: i.companyUuid, workflowUuid: i.workflow.uuid, entityType: i.entityType, entityUuid: i.entityUuid, amount: i.amount.toFixed(4), status: i.status, submitterUserUuid: i.submitterUserUuid, approverUserUuid: i.approverUserUuid, decisionNotes: i.decisionNotes, decidedAt: i.decidedAt?.toISOString() ?? null, createdAt: i.createdAt.toISOString() } });
  }));
  r.post("/requests/:requestUuid/decide", createPermissionMiddleware(GOVERNANCE_PERMISSIONS.approvalManage, c), wrap(async (req, res) => {
    const b = z.object({ decision: z.enum(["APPROVE", "REJECT"]), decisionNotes: z.string().max(500).nullable().optional() }).safeParse(req.body);
    if (!b.success) { res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "Invalid request.", details: b.error.issues } }); return; }
    const i = await decideApprovalRequest(req.tenantId!, req.user!.userUuid, req.params.requestUuid!, b.data.decision, b.data.decisionNotes, deps);
    res.json({ data: { uuid: i.uuid, companyUuid: i.companyUuid, workflowUuid: i.workflow.uuid, entityType: i.entityType, entityUuid: i.entityUuid, amount: i.amount.toFixed(4), status: i.status, submitterUserUuid: i.submitterUserUuid, approverUserUuid: i.approverUserUuid, decisionNotes: i.decisionNotes, decidedAt: i.decidedAt?.toISOString() ?? null, createdAt: i.createdAt.toISOString() } });
  }));
  return r;
}

export function createDelegationRouter(deps = createDefaultDeps()): Router {
  const r = Router();
  const c = deps.authorizationPermissionCheck;
  r.get("/", createPermissionMiddleware(GOVERNANCE_PERMISSIONS.delegationManage, c), wrap(async (req, res) => {
    const q = companyQ.safeParse(req.query);
    if (!q.success) { res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "companyUuid required." } }); return; }
    const items = await listDelegations(req.tenantId!, req.user!.userUuid, q.data.companyUuid, deps);
    res.json({ data: items.map((i) => ({ uuid: i.uuid, companyUuid: i.companyUuid, delegatorUserUuid: i.delegatorUserUuid, delegateUserUuid: i.delegateUserUuid, scope: i.scope, startDate: i.startDate.toISOString(), endDate: i.endDate.toISOString(), reason: i.reason, isActive: i.isActive })) });
  }));
  r.post("/", createPermissionMiddleware(GOVERNANCE_PERMISSIONS.delegationManage, c), wrap(async (req, res) => {
    const b = z.object({ companyUuid: z.string().uuid(), delegateUserUuid: z.string().uuid(), scope: z.string().min(1).max(120), startDate: z.string().datetime(), endDate: z.string().datetime(), reason: z.string().max(255).nullable().optional() }).safeParse(req.body);
    if (!b.success) { res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "Invalid request.", details: b.error.issues } }); return; }
    const i = await createDelegation(req.tenantId!, req.user!.userUuid, { ...b.data, startDate: new Date(b.data.startDate), endDate: new Date(b.data.endDate) }, deps);
    res.status(201).json({ data: { uuid: i.uuid, companyUuid: i.companyUuid, delegatorUserUuid: i.delegatorUserUuid, delegateUserUuid: i.delegateUserUuid, scope: i.scope, startDate: i.startDate.toISOString(), endDate: i.endDate.toISOString(), reason: i.reason, isActive: i.isActive } });
  }));
  r.post("/:delegationUuid/revoke", createPermissionMiddleware(GOVERNANCE_PERMISSIONS.delegationManage, c), wrap(async (req, res) => {
    const i = await revokeDelegation(req.tenantId!, req.user!.userUuid, req.params.delegationUuid!, deps);
    res.json({ data: { uuid: i.uuid, isActive: i.isActive } });
  }));
  return r;
}
