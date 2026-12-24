import {
  ApiIntegration,
  Attachment,
  ExportLog,
  ImportJob,
  ImportRowError,
} from "../entities/platform.entities";
import {
  ApiIntegrationStatus,
  ExportFormat,
  ExportTargetType,
  ImportJobStatus,
  ImportTargetType,
} from "../enums/platform.enums";

export interface ExportDatasetResult {
  rowCount: number;
  rows: Array<Record<string, string | number | boolean | null>>;
}

export interface IPlatformRepository {
  createAttachment(
    tenantId: bigint,
    props: {
      companyUuid: string;
      entityType: string;
      entityUuid: string;
      fileName: string;
      mimeType: string;
      sizeBytes: number;
      storageKey: string;
      requiredPermissionKey: string;
      uploadedByUserUuid: string;
      retentionUntil: Date | null;
    },
  ): Promise<Attachment>;
  findAttachmentByUuid(tenantId: bigint, uuid: string): Promise<Attachment | null>;
  listAttachments(
    tenantId: bigint,
    filter: { companyUuid?: string; entityType?: string; entityUuid?: string },
  ): Promise<Attachment[]>;
  softDeleteAttachment(tenantId: bigint, uuid: string, deletedAt: Date): Promise<void>;

  createImportJob(
    tenantId: bigint,
    props: {
      companyUuid: string;
      targetType: ImportTargetType;
      fileName: string;
      status: ImportJobStatus;
      totalRows: number;
      successRows: number;
      failedRows: number;
      errorReport: ImportRowError[];
      initiatedByUserUuid: string;
      approvedByUserUuid?: string | null;
      completedAt: Date | null;
    },
  ): Promise<ImportJob>;
  findImportJobByUuid(tenantId: bigint, uuid: string): Promise<ImportJob | null>;
  listImportJobs(tenantId: bigint, companyUuid: string): Promise<ImportJob[]>;

  createExportLog(
    tenantId: bigint,
    props: {
      companyUuid: string;
      targetType: ExportTargetType;
      format: ExportFormat;
      dateFrom: Date | null;
      dateTo: Date | null;
      rowCount: number;
      exportedByUserUuid: string;
    },
  ): Promise<ExportLog>;
  listExportLogs(tenantId: bigint, companyUuid: string): Promise<ExportLog[]>;
  buildExportDataset(
    tenantId: bigint,
    companyUuid: string,
    targetType: ExportTargetType,
  ): Promise<ExportDatasetResult>;

  createApiIntegration(
    tenantId: bigint,
    props: {
      companyUuid: string;
      name: string;
      description: string | null;
      clientId: string;
      grantedScopes: string[];
      status: ApiIntegrationStatus;
    },
  ): Promise<ApiIntegration>;
  findApiIntegrationByUuid(tenantId: bigint, uuid: string): Promise<ApiIntegration | null>;
  listApiIntegrations(tenantId: bigint, companyUuid: string): Promise<ApiIntegration[]>;
  authorizeApiIntegration(
    tenantId: bigint,
    uuid: string,
    props: {
      grantedScopes: string[];
      secretHash: string;
      secretPrefix: string;
      authorizedByUserUuid: string;
      authorizedAt: Date;
    },
  ): Promise<ApiIntegration>;
  revokeApiIntegration(
    tenantId: bigint,
    uuid: string,
    props: {
      revokedByUserUuid: string;
      revokedAt: Date;
      revocationReason: string | null;
    },
  ): Promise<ApiIntegration>;
}
