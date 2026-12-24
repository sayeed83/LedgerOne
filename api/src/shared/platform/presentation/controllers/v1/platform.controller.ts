import { Request, Response } from "express";
import { z } from "zod";
import { PlatformDependencies } from "../../../business/platform.composition";
import {
  authorizeApiIntegration,
  createApiIntegration,
  createAttachment,
  deleteAttachment,
  executeExport,
  getImportJob,
  listApiIntegrations,
  listAttachments,
  listExportLogs,
  listImportJobs,
  revokeApiIntegration,
  runImportJob,
} from "../../../business/platform.service";
import {
  ApiIntegration,
  Attachment,
  ExportLog,
  ImportJob,
} from "../../../domain/entities/platform.entities";
import {
  ExportFormat,
  ExportTargetType,
  ImportTargetType,
} from "../../../domain/enums/platform.enums";
import {
  DomainError,
  PermissionDeniedError,
  PlatformConflictError,
  PlatformNotFoundError,
  PlatformValidationError,
} from "../../../domain/errors/platform.errors";

const companyQuerySchema = z.object({ companyUuid: z.string().uuid() });
const attachmentQuerySchema = z.object({
  companyUuid: z.string().uuid().optional(),
  entityType: z.string().trim().min(1).max(80).optional(),
  entityUuid: z.string().uuid().optional(),
});
const createAttachmentSchema = z.object({
  companyUuid: z.string().uuid(),
  entityType: z.string().trim().min(1).max(80),
  entityUuid: z.string().uuid(),
  fileName: z.string().trim().min(1).max(255),
  mimeType: z.string().trim().min(1).max(120),
  sizeBytes: z.coerce.number().int().positive(),
  requiredPermissionKey: z.string().trim().min(1).max(120),
  retentionUntil: z.string().datetime().nullable().optional(),
});
const runImportSchema = z.object({
  companyUuid: z.string().uuid(),
  targetType: z.nativeEnum(ImportTargetType),
  fileName: z.string().trim().min(1).max(255),
  rows: z.array(z.record(z.unknown())).min(1),
});
const executeExportSchema = z.object({
  companyUuid: z.string().uuid(),
  targetType: z.nativeEnum(ExportTargetType),
  format: z.nativeEnum(ExportFormat),
  dateFrom: z.string().datetime().nullable().optional(),
  dateTo: z.string().datetime().nullable().optional(),
});
const createIntegrationSchema = z.object({
  companyUuid: z.string().uuid(),
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(255).nullable().optional(),
  requestedScopes: z.array(z.string().trim().min(1)).min(1),
});
const authorizeIntegrationSchema = z.object({
  grantedScopes: z.array(z.string().trim().min(1)).min(1),
});
const revokeIntegrationSchema = z.object({
  reason: z.string().trim().max(255).nullable().optional(),
});

function toAttachment(a: Attachment) {
  return {
    uuid: a.uuid,
    companyUuid: a.companyUuid,
    entityType: a.entityType,
    entityUuid: a.entityUuid,
    fileName: a.fileName,
    mimeType: a.mimeType,
    sizeBytes: a.sizeBytes,
    storageKey: a.storageKey,
    requiredPermissionKey: a.requiredPermissionKey,
    uploadedByUserUuid: a.uploadedByUserUuid,
    retentionUntil: a.retentionUntil ? a.retentionUntil.toISOString() : null,
    createdAt: a.createdAt.toISOString(),
  };
}

function toImportJob(j: ImportJob) {
  return {
    uuid: j.uuid,
    companyUuid: j.companyUuid,
    targetType: j.targetType,
    fileName: j.fileName,
    status: j.status,
    totalRows: j.totalRows,
    successRows: j.successRows,
    failedRows: j.failedRows,
    errorReport: j.errorReport,
    initiatedByUserUuid: j.initiatedByUserUuid,
    approvedByUserUuid: j.approvedByUserUuid,
    completedAt: j.completedAt ? j.completedAt.toISOString() : null,
    createdAt: j.createdAt.toISOString(),
  };
}

function toExportLog(l: ExportLog) {
  return {
    uuid: l.uuid,
    companyUuid: l.companyUuid,
    targetType: l.targetType,
    format: l.format,
    dateFrom: l.dateFrom ? l.dateFrom.toISOString() : null,
    dateTo: l.dateTo ? l.dateTo.toISOString() : null,
    rowCount: l.rowCount,
    exportedByUserUuid: l.exportedByUserUuid,
    createdAt: l.createdAt.toISOString(),
  };
}

function toIntegration(i: ApiIntegration) {
  return {
    uuid: i.uuid,
    companyUuid: i.companyUuid,
    name: i.name,
    description: i.description,
    clientId: i.clientId,
    secretPrefix: i.secretPrefix,
    grantedScopes: i.grantedScopes,
    status: i.status,
    authorizedByUserUuid: i.authorizedByUserUuid,
    authorizedAt: i.authorizedAt ? i.authorizedAt.toISOString() : null,
    revokedByUserUuid: i.revokedByUserUuid,
    revokedAt: i.revokedAt ? i.revokedAt.toISOString() : null,
    revocationReason: i.revocationReason,
    createdAt: i.createdAt.toISOString(),
    updatedAt: i.updatedAt.toISOString(),
  };
}

function handleError(res: Response, error: unknown): void {
  if (error instanceof DomainError) {
    if (error instanceof PermissionDeniedError) {
      res.status(403).json({ error: { code: "PLATFORM_PERMISSION_DENIED", message: error.message } });
      return;
    }
    if (error instanceof PlatformNotFoundError) {
      res.status(404).json({ error: { code: "PLATFORM_NOT_FOUND", message: error.message } });
      return;
    }
    if (error instanceof PlatformConflictError) {
      res.status(409).json({ error: { code: "PLATFORM_CONFLICT", message: error.message } });
      return;
    }
    if (error instanceof PlatformValidationError) {
      res.status(422).json({ error: { code: "PLATFORM_VALIDATION_ERROR", message: error.message } });
      return;
    }
  }
  console.error("Unhandled error in Platform controller:", error);
  res.status(500).json({ error: { code: "INTERNAL_SERVER_ERROR", message: "An unexpected error occurred." } });
}

function auth(req: Request, res: Response) {
  if (!req.user?.userUuid || req.tenantId === undefined) {
    res.status(401).json({ error: { code: "AUTH_UNAUTHORIZED", message: "Authentication required." } });
    return null;
  }
  return { tenantId: req.tenantId, userUuid: req.user.userUuid };
}

// Attachments
export function listAttachmentsController(deps: PlatformDependencies) {
  return async (req: Request, res: Response): Promise<void> => {
    try {
      const ctx = auth(req, res);
      if (!ctx) return;
      const q = attachmentQuerySchema.safeParse(req.query);
      if (!q.success) {
        res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "Invalid query.", details: q.error.issues } });
        return;
      }
      const list = await listAttachments({ ...ctx, ...q.data }, deps);
      res.status(200).json({ data: list.map(toAttachment) });
    } catch (e) {
      handleError(res, e);
    }
  };
}

export function createAttachmentController(deps: PlatformDependencies) {
  return async (req: Request, res: Response): Promise<void> => {
    try {
      const ctx = auth(req, res);
      if (!ctx) return;
      const body = createAttachmentSchema.safeParse(req.body);
      if (!body.success) {
        res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "Invalid request.", details: body.error.issues } });
        return;
      }
      const created = await createAttachment(
        {
          ...ctx,
          ...body.data,
          retentionUntil: body.data.retentionUntil ? new Date(body.data.retentionUntil) : null,
        },
        deps,
      );
      res.status(201).json({ data: toAttachment(created) });
    } catch (e) {
      handleError(res, e);
    }
  };
}

export function deleteAttachmentController(deps: PlatformDependencies) {
  return async (req: Request, res: Response): Promise<void> => {
    try {
      const ctx = auth(req, res);
      if (!ctx) return;
      const uuid = z.string().uuid().safeParse(req.params.attachmentUuid);
      if (!uuid.success) {
        res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "Invalid attachmentUuid." } });
        return;
      }
      await deleteAttachment({ ...ctx, attachmentUuid: uuid.data }, deps);
      res.status(204).send();
    } catch (e) {
      handleError(res, e);
    }
  };
}

// Imports
export function listImportJobsController(deps: PlatformDependencies) {
  return async (req: Request, res: Response): Promise<void> => {
    try {
      const ctx = auth(req, res);
      if (!ctx) return;
      const q = companyQuerySchema.safeParse(req.query);
      if (!q.success) {
        res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "Invalid query." } });
        return;
      }
      const list = await listImportJobs({ ...ctx, companyUuid: q.data.companyUuid }, deps);
      res.status(200).json({ data: list.map(toImportJob) });
    } catch (e) {
      handleError(res, e);
    }
  };
}

export function getImportJobController(deps: PlatformDependencies) {
  return async (req: Request, res: Response): Promise<void> => {
    try {
      const ctx = auth(req, res);
      if (!ctx) return;
      const uuid = z.string().uuid().safeParse(req.params.importJobUuid);
      if (!uuid.success) {
        res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "Invalid importJobUuid." } });
        return;
      }
      const job = await getImportJob({ ...ctx, importJobUuid: uuid.data }, deps);
      res.status(200).json({ data: toImportJob(job) });
    } catch (e) {
      handleError(res, e);
    }
  };
}

export function runImportJobController(deps: PlatformDependencies) {
  return async (req: Request, res: Response): Promise<void> => {
    try {
      const ctx = auth(req, res);
      if (!ctx) return;
      const body = runImportSchema.safeParse(req.body);
      if (!body.success) {
        res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "Invalid request.", details: body.error.issues } });
        return;
      }
      const job = await runImportJob({ ...ctx, ...body.data }, deps);
      res.status(201).json({ data: toImportJob(job) });
    } catch (e) {
      handleError(res, e);
    }
  };
}

// Exports
export function listExportLogsController(deps: PlatformDependencies) {
  return async (req: Request, res: Response): Promise<void> => {
    try {
      const ctx = auth(req, res);
      if (!ctx) return;
      const q = companyQuerySchema.safeParse(req.query);
      if (!q.success) {
        res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "Invalid query." } });
        return;
      }
      const list = await listExportLogs({ ...ctx, companyUuid: q.data.companyUuid }, deps);
      res.status(200).json({ data: list.map(toExportLog) });
    } catch (e) {
      handleError(res, e);
    }
  };
}

export function executeExportController(deps: PlatformDependencies) {
  return async (req: Request, res: Response): Promise<void> => {
    try {
      const ctx = auth(req, res);
      if (!ctx) return;
      const body = executeExportSchema.safeParse(req.body);
      if (!body.success) {
        res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "Invalid request.", details: body.error.issues } });
        return;
      }
      const result = await executeExport(
        {
          ...ctx,
          companyUuid: body.data.companyUuid,
          targetType: body.data.targetType,
          format: body.data.format,
          dateFrom: body.data.dateFrom ? new Date(body.data.dateFrom) : null,
          dateTo: body.data.dateTo ? new Date(body.data.dateTo) : null,
        },
        deps,
      );
      res.status(201).json({
        data: {
          log: toExportLog(result.log),
          contentType: result.contentType,
          payload: result.payload,
        },
      });
    } catch (e) {
      handleError(res, e);
    }
  };
}

// API Integrations
export function listApiIntegrationsController(deps: PlatformDependencies) {
  return async (req: Request, res: Response): Promise<void> => {
    try {
      const ctx = auth(req, res);
      if (!ctx) return;
      const q = companyQuerySchema.safeParse(req.query);
      if (!q.success) {
        res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "Invalid query." } });
        return;
      }
      const list = await listApiIntegrations({ ...ctx, companyUuid: q.data.companyUuid }, deps);
      res.status(200).json({ data: list.map(toIntegration) });
    } catch (e) {
      handleError(res, e);
    }
  };
}

export function createApiIntegrationController(deps: PlatformDependencies) {
  return async (req: Request, res: Response): Promise<void> => {
    try {
      const ctx = auth(req, res);
      if (!ctx) return;
      const body = createIntegrationSchema.safeParse(req.body);
      if (!body.success) {
        res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "Invalid request.", details: body.error.issues } });
        return;
      }
      const created = await createApiIntegration({ ...ctx, ...body.data }, deps);
      res.status(201).json({ data: toIntegration(created) });
    } catch (e) {
      handleError(res, e);
    }
  };
}

export function authorizeApiIntegrationController(deps: PlatformDependencies) {
  return async (req: Request, res: Response): Promise<void> => {
    try {
      const ctx = auth(req, res);
      if (!ctx) return;
      const uuid = z.string().uuid().safeParse(req.params.integrationUuid);
      if (!uuid.success) {
        res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "Invalid integrationUuid." } });
        return;
      }
      const body = authorizeIntegrationSchema.safeParse(req.body);
      if (!body.success) {
        res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "Invalid request.", details: body.error.issues } });
        return;
      }
      const result = await authorizeApiIntegration(
        { ...ctx, integrationUuid: uuid.data, grantedScopes: body.data.grantedScopes },
        deps,
      );
      res.status(200).json({
        data: {
          ...toIntegration(result.integration),
          oneTimeClientSecret: result.oneTimeClientSecret,
        },
      });
    } catch (e) {
      handleError(res, e);
    }
  };
}

export function revokeApiIntegrationController(deps: PlatformDependencies) {
  return async (req: Request, res: Response): Promise<void> => {
    try {
      const ctx = auth(req, res);
      if (!ctx) return;
      const uuid = z.string().uuid().safeParse(req.params.integrationUuid);
      if (!uuid.success) {
        res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "Invalid integrationUuid." } });
        return;
      }
      const body = revokeIntegrationSchema.safeParse(req.body);
      if (!body.success) {
        res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "Invalid request." } });
        return;
      }
      const revoked = await revokeApiIntegration(
        { ...ctx, integrationUuid: uuid.data, reason: body.data.reason ?? null },
        deps,
      );
      res.status(200).json({ data: toIntegration(revoked) });
    } catch (e) {
      handleError(res, e);
    }
  };
}
