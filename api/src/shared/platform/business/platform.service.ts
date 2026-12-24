import { createHash, randomBytes, randomUUID } from "crypto";
import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import type { IAuditRecordContract } from "../../audit/module.manifest";
import {
  ApiIntegration,
  Attachment,
  ExportLog,
  ImportJob,
  ImportRowError,
} from "../domain/entities/platform.entities";
import {
  ApiIntegrationStatus,
  ExportFormat,
  ExportTargetType,
  ImportJobStatus,
  ImportTargetType,
} from "../domain/enums/platform.enums";
import {
  PermissionDeniedError,
  PlatformConflictError,
  PlatformNotFoundError,
  PlatformValidationError,
} from "../domain/errors/platform.errors";
import { IPlatformRepository } from "../domain/interfaces/platform-repository.interface";

export const PLATFORM_PERMISSIONS = {
  attachmentView: "platform.attachment.view",
  attachmentCreate: "platform.attachment.create",
  attachmentDelete: "platform.attachment.delete",
  importView: "platform.import.view",
  importExecute: "platform.import.execute",
  exportView: "platform.export.view",
  exportExecute: "platform.export.execute",
  integrationView: "platform.integration.view",
  integrationCreate: "platform.integration.create",
  integrationAuthorize: "platform.integration.authorize",
  integrationRevoke: "platform.integration.revoke",
} as const;

export type PlatformPermissionKey =
  (typeof PLATFORM_PERMISSIONS)[keyof typeof PLATFORM_PERMISSIONS];

export interface PlatformServiceDeps {
  repository: IPlatformRepository;
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
  auditRecord: IAuditRecordContract;
}

async function requirePermission(
  checker: IAuthorizationPermissionCheckContract,
  tenantId: bigint,
  userUuid: string,
  permissionKey: PlatformPermissionKey,
): Promise<void> {
  const allowed = await checker.hasPermission({ tenantId, userUuid, permissionKey });
  if (!allowed) throw new PermissionDeniedError(userUuid, permissionKey);
}

async function recordAuditSafe(
  auditRecord: IAuditRecordContract,
  input: Parameters<IAuditRecordContract["record"]>[0],
): Promise<void> {
  await auditRecord.record(input);
}

// --- Ch.87 Attachments ---

export async function createAttachment(
  input: {
    tenantId: bigint;
    userUuid: string;
    companyUuid: string;
    entityType: string;
    entityUuid: string;
    fileName: string;
    mimeType: string;
    sizeBytes: number;
    requiredPermissionKey: string;
    retentionUntil?: Date | null;
  },
  deps: PlatformServiceDeps,
): Promise<Attachment> {
  await requirePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PLATFORM_PERMISSIONS.attachmentCreate,
  );
  if (input.sizeBytes <= 0 || input.sizeBytes > 25 * 1024 * 1024) {
    throw new PlatformValidationError("Attachment sizeBytes must be between 1 byte and 25 MB.");
  }
  const safeName = input.fileName.trim().replace(/[^a-zA-Z0-9._-]/g, "_");
  const storageKey = `tenant-${input.tenantId}/${input.entityType.toLowerCase()}/${input.entityUuid}/${randomUUID()}-${safeName}`;
  const attachment = await deps.repository.createAttachment(input.tenantId, {
    companyUuid: input.companyUuid,
    entityType: input.entityType.trim(),
    entityUuid: input.entityUuid,
    fileName: input.fileName.trim(),
    mimeType: input.mimeType.trim(),
    sizeBytes: input.sizeBytes,
    storageKey,
    requiredPermissionKey: input.requiredPermissionKey.trim(),
    uploadedByUserUuid: input.userUuid,
    retentionUntil: input.retentionUntil ?? null,
  });
  await recordAuditSafe(deps.auditRecord, {
    tenantId: input.tenantId,
    companyUuid: input.companyUuid,
    actorUserUuid: input.userUuid,
    action: "ATTACHMENT_CREATED",
    entityType: "Attachment",
    entityUuid: attachment.uuid,
    afterValues: { fileName: attachment.fileName, entityType: attachment.entityType, entityUuid: attachment.entityUuid },
  });
  return attachment;
}

export async function listAttachments(
  input: {
    tenantId: bigint;
    userUuid: string;
    companyUuid?: string;
    entityType?: string;
    entityUuid?: string;
  },
  deps: PlatformServiceDeps,
): Promise<Attachment[]> {
  await requirePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PLATFORM_PERMISSIONS.attachmentView,
  );
  return deps.repository.listAttachments(input.tenantId, input);
}

export async function deleteAttachment(
  input: { tenantId: bigint; userUuid: string; attachmentUuid: string },
  deps: PlatformServiceDeps,
): Promise<void> {
  await requirePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PLATFORM_PERMISSIONS.attachmentDelete,
  );
  const existing = await deps.repository.findAttachmentByUuid(input.tenantId, input.attachmentUuid);
  if (!existing) throw new PlatformNotFoundError("Attachment", input.attachmentUuid);
  if (existing.retentionUntil && existing.retentionUntil.getTime() > Date.now()) {
    throw new PlatformConflictError(
      `Attachment '${existing.fileName}' is locked under audit retention until ${existing.retentionUntil.toISOString()} (ATC-002).`,
    );
  }
  await deps.repository.softDeleteAttachment(input.tenantId, input.attachmentUuid, new Date());
  await recordAuditSafe(deps.auditRecord, {
    tenantId: input.tenantId,
    companyUuid: existing.companyUuid,
    actorUserUuid: input.userUuid,
    action: "ATTACHMENT_DELETED",
    entityType: "Attachment",
    entityUuid: existing.uuid,
    beforeValues: { fileName: existing.fileName, entityType: existing.entityType },
  });
}

// --- Ch.88 Imports ---

function validateImportRow(
  targetType: ImportTargetType,
  row: Record<string, unknown>,
  rowNumber: number,
): ImportRowError[] {
  const errors: ImportRowError[] = [];
  const str = (key: string) => (typeof row[key] === "string" ? row[key].trim() : "");
  switch (targetType) {
    case ImportTargetType.Product:
      if (!str("productCode")) errors.push({ rowNumber, field: "productCode", message: "productCode is required (PRD-001)." });
      if (!str("name")) errors.push({ rowNumber, field: "name", message: "name is required." });
      break;
    case ImportTargetType.Customer:
      if (!str("name")) errors.push({ rowNumber, field: "name", message: "Customer name is required (Ch.45)." });
      break;
    case ImportTargetType.Vendor:
      if (!str("name")) errors.push({ rowNumber, field: "name", message: "Vendor name is required (Ch.54)." });
      break;
    case ImportTargetType.OpeningBalance: {
      if (!str("accountCode")) errors.push({ rowNumber, field: "accountCode", message: "accountCode is required." });
      const debit = Number(row.debit ?? 0);
      const credit = Number(row.credit ?? 0);
      if (!Number.isFinite(debit) || !Number.isFinite(credit) || (debit <= 0 && credit <= 0) || (debit > 0 && credit > 0)) {
        errors.push({ rowNumber, field: "amount", message: "Exactly one of debit or credit must be positive (DBL-003)." });
      }
      break;
    }
  }
  return errors;
}

export async function runImportJob(
  input: {
    tenantId: bigint;
    userUuid: string;
    companyUuid: string;
    targetType: ImportTargetType;
    fileName: string;
    rows: Array<Record<string, unknown>>;
  },
  deps: PlatformServiceDeps,
): Promise<ImportJob> {
  await requirePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PLATFORM_PERMISSIONS.importExecute,
  );
  if (input.rows.length === 0) {
    throw new PlatformValidationError("Import job must include at least one row.");
  }

  const errorReport: ImportRowError[] = [];
  let successRows = 0;
  let failedRows = 0;
  const seenKeys = new Set<string>();

  input.rows.forEach((row, index) => {
    const rowNumber = index + 1;
    const rowErrors = validateImportRow(input.targetType, row, rowNumber);
    if (input.targetType === ImportTargetType.Product && typeof row.productCode === "string") {
      const code = row.productCode.trim().toUpperCase();
      if (code && seenKeys.has(code)) {
        rowErrors.push({ rowNumber, field: "productCode", message: `Duplicate productCode '${code}' in batch (PRD-001).` });
      }
      if (code) seenKeys.add(code);
    }
    if (rowErrors.length > 0) {
      failedRows += 1;
      errorReport.push(...rowErrors);
    } else {
      successRows += 1;
    }
  });

  const status = successRows === 0 ? ImportJobStatus.Failed : ImportJobStatus.Completed;
  const job = await deps.repository.createImportJob(input.tenantId, {
    companyUuid: input.companyUuid,
    targetType: input.targetType,
    fileName: input.fileName.trim(),
    status,
    totalRows: input.rows.length,
    successRows,
    failedRows,
    errorReport,
    initiatedByUserUuid: input.userUuid,
    completedAt: new Date(),
  });

  await recordAuditSafe(deps.auditRecord, {
    tenantId: input.tenantId,
    companyUuid: input.companyUuid,
    actorUserUuid: input.userUuid,
    action: "IMPORT_EXECUTED",
    entityType: "ImportJob",
    entityUuid: job.uuid,
    afterValues: { targetType: job.targetType, fileName: job.fileName, totalRows: job.totalRows, successRows, failedRows },
  });
  return job;
}

export async function listImportJobs(
  input: { tenantId: bigint; userUuid: string; companyUuid: string },
  deps: PlatformServiceDeps,
): Promise<ImportJob[]> {
  await requirePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PLATFORM_PERMISSIONS.importView,
  );
  return deps.repository.listImportJobs(input.tenantId, input.companyUuid);
}

export async function getImportJob(
  input: { tenantId: bigint; userUuid: string; importJobUuid: string },
  deps: PlatformServiceDeps,
): Promise<ImportJob> {
  await requirePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PLATFORM_PERMISSIONS.importView,
  );
  const job = await deps.repository.findImportJobByUuid(input.tenantId, input.importJobUuid);
  if (!job) throw new PlatformNotFoundError("ImportJob", input.importJobUuid);
  return job;
}

// --- Ch.89 Exports ---

function toCsv(rows: Array<Record<string, string | number | boolean | null>>): string {
  if (rows.length === 0) return "";
  const headers = Object.keys(rows[0]!);
  const escape = (val: unknown) => {
    const str = val === null || val === undefined ? "" : String(val);
    return str.includes(",") || str.includes('"') || str.includes("\n")
      ? `"${str.replace(/"/g, '""')}"`
      : str;
  };
  return [headers.join(","), ...rows.map((r) => headers.map((h) => escape(r[h])).join(","))].join("\n");
}

export async function executeExport(
  input: {
    tenantId: bigint;
    userUuid: string;
    companyUuid: string;
    targetType: ExportTargetType;
    format: ExportFormat;
    dateFrom?: Date | null;
    dateTo?: Date | null;
  },
  deps: PlatformServiceDeps,
): Promise<{ log: ExportLog; payload: string; contentType: string }> {
  await requirePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PLATFORM_PERMISSIONS.exportExecute,
  );
  const dataset = await deps.repository.buildExportDataset(
    input.tenantId,
    input.companyUuid,
    input.targetType,
  );
  const log = await deps.repository.createExportLog(input.tenantId, {
    companyUuid: input.companyUuid,
    targetType: input.targetType,
    format: input.format,
    dateFrom: input.dateFrom ?? null,
    dateTo: input.dateTo ?? null,
    rowCount: dataset.rowCount,
    exportedByUserUuid: input.userUuid,
  });

  await recordAuditSafe(deps.auditRecord, {
    tenantId: input.tenantId,
    companyUuid: input.companyUuid,
    actorUserUuid: input.userUuid,
    action: "EXPORT_EXECUTED",
    entityType: "ExportLog",
    entityUuid: log.uuid,
    afterValues: { targetType: log.targetType, format: log.format, rowCount: log.rowCount },
  });

  if (input.format === ExportFormat.Csv) {
    return { log, payload: toCsv(dataset.rows), contentType: "text/csv" };
  }
  return {
    log,
    payload: JSON.stringify({ targetType: input.targetType, rowCount: dataset.rowCount, rows: dataset.rows }, null, 2),
    contentType: "application/json",
  };
}

export async function listExportLogs(
  input: { tenantId: bigint; userUuid: string; companyUuid: string },
  deps: PlatformServiceDeps,
): Promise<ExportLog[]> {
  await requirePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PLATFORM_PERMISSIONS.exportView,
  );
  return deps.repository.listExportLogs(input.tenantId, input.companyUuid);
}

// --- Ch.90 API Integrations ---

export async function createApiIntegration(
  input: {
    tenantId: bigint;
    userUuid: string;
    companyUuid: string;
    name: string;
    description?: string | null;
    requestedScopes: string[];
  },
  deps: PlatformServiceDeps,
): Promise<ApiIntegration> {
  await requirePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PLATFORM_PERMISSIONS.integrationCreate,
  );
  const name = input.name.trim();
  if (!name) throw new PlatformValidationError("Integration name is required.");
  const scopes = [...new Set(input.requestedScopes.map((s) => s.trim()).filter(Boolean))];
  if (scopes.length === 0) {
    throw new PlatformValidationError("At least one explicit permission scope is required (API-001).");
  }
  const clientId = `lo_cli_${randomBytes(12).toString("hex")}`;
  const created = await deps.repository.createApiIntegration(input.tenantId, {
    companyUuid: input.companyUuid,
    name,
    description: input.description?.trim() || null,
    clientId,
    grantedScopes: scopes,
    status: ApiIntegrationStatus.Requested,
  });
  await recordAuditSafe(deps.auditRecord, {
    tenantId: input.tenantId,
    companyUuid: input.companyUuid,
    actorUserUuid: input.userUuid,
    action: "API_INTEGRATION_REQUESTED",
    entityType: "ApiIntegration",
    entityUuid: created.uuid,
    afterValues: { name: created.name, clientId: created.clientId, requestedScopes: scopes },
  });
  return created;
}

export async function authorizeApiIntegration(
  input: {
    tenantId: bigint;
    userUuid: string;
    integrationUuid: string;
    grantedScopes: string[];
  },
  deps: PlatformServiceDeps,
): Promise<{ integration: ApiIntegration; oneTimeClientSecret: string }> {
  await requirePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PLATFORM_PERMISSIONS.integrationAuthorize,
  );
  const existing = await deps.repository.findApiIntegrationByUuid(input.tenantId, input.integrationUuid);
  if (!existing) throw new PlatformNotFoundError("ApiIntegration", input.integrationUuid);
  if (existing.status === ApiIntegrationStatus.Revoked) {
    throw new PlatformConflictError("Revoked API integrations cannot be re-authorized.");
  }
  const scopes = [...new Set(input.grantedScopes.map((s) => s.trim()).filter(Boolean))];
  if (scopes.length === 0) {
    throw new PlatformValidationError("At least one explicit granted scope is required (API-001).");
  }
  const rawSecret = `lo_sec_${randomBytes(24).toString("hex")}`;
  const secretHash = createHash("sha256").update(rawSecret).digest("hex");
  const secretPrefix = rawSecret.slice(0, 12);

  const integration = await deps.repository.authorizeApiIntegration(
    input.tenantId,
    input.integrationUuid,
    {
      grantedScopes: scopes,
      secretHash,
      secretPrefix,
      authorizedByUserUuid: input.userUuid,
      authorizedAt: new Date(),
    },
  );
  await recordAuditSafe(deps.auditRecord, {
    tenantId: input.tenantId,
    companyUuid: existing.companyUuid,
    actorUserUuid: input.userUuid,
    action: "API_INTEGRATION_AUTHORIZED",
    entityType: "ApiIntegration",
    entityUuid: integration.uuid,
    afterValues: { clientId: integration.clientId, grantedScopes: scopes },
  });
  return { integration, oneTimeClientSecret: rawSecret };
}

export async function revokeApiIntegration(
  input: {
    tenantId: bigint;
    userUuid: string;
    integrationUuid: string;
    reason?: string | null;
  },
  deps: PlatformServiceDeps,
): Promise<ApiIntegration> {
  await requirePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PLATFORM_PERMISSIONS.integrationRevoke,
  );
  const existing = await deps.repository.findApiIntegrationByUuid(input.tenantId, input.integrationUuid);
  if (!existing) throw new PlatformNotFoundError("ApiIntegration", input.integrationUuid);
  if (existing.status === ApiIntegrationStatus.Revoked) return existing;

  const integration = await deps.repository.revokeApiIntegration(
    input.tenantId,
    input.integrationUuid,
    {
      revokedByUserUuid: input.userUuid,
      revokedAt: new Date(),
      revocationReason: input.reason?.trim() || null,
    },
  );
  await recordAuditSafe(deps.auditRecord, {
    tenantId: input.tenantId,
    companyUuid: existing.companyUuid,
    actorUserUuid: input.userUuid,
    action: "API_INTEGRATION_REVOKED",
    entityType: "ApiIntegration",
    entityUuid: integration.uuid,
    reason: input.reason?.trim() || null,
    beforeValues: { status: existing.status },
    afterValues: { status: integration.status },
  });
  return integration;
}

export async function listApiIntegrations(
  input: { tenantId: bigint; userUuid: string; companyUuid: string },
  deps: PlatformServiceDeps,
): Promise<ApiIntegration[]> {
  await requirePermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PLATFORM_PERMISSIONS.integrationView,
  );
  return deps.repository.listApiIntegrations(input.tenantId, input.companyUuid);
}
