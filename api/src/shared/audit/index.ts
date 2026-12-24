import { Router } from "express";
import { createPermissionMiddleware } from "../../common/middleware/permission.middleware";
import { AUDIT_PERMISSIONS } from "./business/audit-authorization";
import { AuditDependencies, createAuditDependencies } from "./business/audit.composition";
import {
  getAuditLogController,
  listAuditLogsController,
  recordAuditLogController,
} from "./presentation/controllers/v1/audit.controller";

/** Resource-named router for Audit Logs (Ch.85, ADR-041 — mounted at `/api/v1/audit-logs`). Immutable append-only (no PUT/DELETE). */
export function createAuditRouter(deps: AuditDependencies): Router {
  const router = Router();
  const checker = deps.authorizationPermissionCheck;

  router.get("/", createPermissionMiddleware(AUDIT_PERMISSIONS.view, checker), listAuditLogsController(deps));
  router.get("/:auditLogUuid", createPermissionMiddleware(AUDIT_PERMISSIONS.view, checker), getAuditLogController(deps));
  router.post("/", createPermissionMiddleware(AUDIT_PERMISSIONS.record, checker), recordAuditLogController(deps));

  return router;
}

export function createDefaultAuditRouter(): Router {
  return createAuditRouter(createAuditDependencies());
}
