import { Request, Response } from "express";
import { AuditDependencies } from "../../../business/audit.composition";
import {
  AuditLogNotFoundError,
  AuditValidationError,
  DomainError,
  PermissionDeniedError,
} from "../../../business/audit-errors";
import { getAuditLog, listAuditLogs, recordAuditLog } from "../../../business/audit.service";
import {
  auditLogUuidParamSchema,
  listAuditLogsQuerySchema,
  recordAuditLogRequestSchema,
} from "../../dto/requests/audit.dto";
import { toAuditLogResponse } from "../../dto/responses/audit.response.dto";

function handleError(res: Response, error: unknown): void {
  if (error instanceof DomainError) {
    if (error instanceof PermissionDeniedError) {
      res.status(403).json({ error: { code: "AUDIT_PERMISSION_DENIED", message: error.message } });
      return;
    }
    if (error instanceof AuditLogNotFoundError) {
      res.status(404).json({ error: { code: "AUDIT_LOG_NOT_FOUND", message: error.message } });
      return;
    }
    if (error instanceof AuditValidationError) {
      res.status(422).json({ error: { code: "AUDIT_VALIDATION_ERROR", message: error.message } });
      return;
    }
  }
  console.error("Unhandled error in Audit controller:", error);
  res.status(500).json({ error: { code: "INTERNAL_SERVER_ERROR", message: "An unexpected error occurred." } });
}

export function listAuditLogsController(deps: AuditDependencies) {
  return async (req: Request, res: Response): Promise<void> => {
    try {
      if (!req.user?.userUuid || req.tenantId === undefined) {
        res.status(401).json({ error: { code: "AUTH_UNAUTHORIZED", message: "Authentication required." } });
        return;
      }
      const query = listAuditLogsQuerySchema.safeParse(req.query);
      if (!query.success) {
        res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "Invalid query.", details: query.error.issues } });
        return;
      }
      const logs = await listAuditLogs(
        { tenantId: req.tenantId, userUuid: req.user.userUuid, ...query.data },
        deps,
      );
      res.status(200).json({ data: logs.map(toAuditLogResponse) });
    } catch (error) {
      handleError(res, error);
    }
  };
}

export function getAuditLogController(deps: AuditDependencies) {
  return async (req: Request, res: Response): Promise<void> => {
    try {
      if (!req.user?.userUuid || req.tenantId === undefined) {
        res.status(401).json({ error: { code: "AUTH_UNAUTHORIZED", message: "Authentication required." } });
        return;
      }
      const params = auditLogUuidParamSchema.safeParse(req.params);
      if (!params.success) {
        res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "Invalid auditLogUuid.", details: params.error.issues } });
        return;
      }
      const log = await getAuditLog(
        { tenantId: req.tenantId, userUuid: req.user.userUuid, auditLogUuid: params.data.auditLogUuid },
        deps,
      );
      res.status(200).json({ data: toAuditLogResponse(log) });
    } catch (error) {
      handleError(res, error);
    }
  };
}

export function recordAuditLogController(deps: AuditDependencies) {
  return async (req: Request, res: Response): Promise<void> => {
    try {
      if (!req.user?.userUuid || req.tenantId === undefined) {
        res.status(401).json({ error: { code: "AUTH_UNAUTHORIZED", message: "Authentication required." } });
        return;
      }
      const body = recordAuditLogRequestSchema.safeParse(req.body);
      if (!body.success) {
        res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "Invalid request.", details: body.error.issues } });
        return;
      }
      const log = await recordAuditLog(
        {
          tenantId: req.tenantId,
          userUuid: req.user.userUuid,
          actorUserUuid: req.user.userUuid,
          companyUuid: body.data.companyUuid ?? null,
          actorType: body.data.actorType,
          action: body.data.action,
          entityType: body.data.entityType,
          entityUuid: body.data.entityUuid ?? null,
          beforeValues: body.data.beforeValues ?? null,
          afterValues: body.data.afterValues ?? null,
          reason: body.data.reason ?? null,
          ipAddress: req.ip ?? null,
          userAgent: req.get("user-agent") ?? null,
          retentionUntil: body.data.retentionUntil ? new Date(body.data.retentionUntil) : null,
        },
        deps,
      );
      res.status(201).json({ data: toAuditLogResponse(log) });
    } catch (error) {
      handleError(res, error);
    }
  };
}
