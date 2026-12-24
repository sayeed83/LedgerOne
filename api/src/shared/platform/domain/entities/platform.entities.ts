import {
  ApiIntegrationStatus,
  ExportFormat,
  ExportTargetType,
  ImportJobStatus,
  ImportTargetType,
} from "../enums/platform.enums";

export class Attachment {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly companyUuid: string,
    public readonly entityType: string,
    public readonly entityUuid: string,
    public readonly fileName: string,
    public readonly mimeType: string,
    public readonly sizeBytes: number,
    public readonly storageKey: string,
    public readonly requiredPermissionKey: string,
    public readonly uploadedByUserUuid: string,
    public readonly retentionUntil: Date | null,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly deletedAt: Date | null,
  ) {}
}

export interface ImportRowError {
  rowNumber: number;
  field: string;
  message: string;
}

export class ImportJob {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly companyUuid: string,
    public readonly targetType: ImportTargetType,
    public readonly fileName: string,
    public readonly status: ImportJobStatus,
    public readonly totalRows: number,
    public readonly successRows: number,
    public readonly failedRows: number,
    public readonly errorReport: ImportRowError[],
    public readonly initiatedByUserUuid: string,
    public readonly approvedByUserUuid: string | null,
    public readonly completedAt: Date | null,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
  ) {}
}

export class ExportLog {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly companyUuid: string,
    public readonly targetType: ExportTargetType,
    public readonly format: ExportFormat,
    public readonly dateFrom: Date | null,
    public readonly dateTo: Date | null,
    public readonly rowCount: number,
    public readonly exportedByUserUuid: string,
    public readonly createdAt: Date,
  ) {}
}

export class ApiIntegration {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly companyUuid: string,
    public readonly name: string,
    public readonly description: string | null,
    public readonly clientId: string,
    public readonly secretHash: string | null,
    public readonly secretPrefix: string | null,
    public readonly grantedScopes: string[],
    public readonly status: ApiIntegrationStatus,
    public readonly authorizedByUserUuid: string | null,
    public readonly authorizedAt: Date | null,
    public readonly revokedByUserUuid: string | null,
    public readonly revokedAt: Date | null,
    public readonly revocationReason: string | null,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly deletedAt: Date | null,
  ) {}
}
