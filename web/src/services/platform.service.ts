import type {
  ApiIntegrationResponseDto,
  AttachmentResponseDto,
  AuditLogResponseDto,
  ExecuteExportResultDto,
  ExportFormat,
  ExportLogResponseDto,
  ExportTargetType,
  ImportJobResponseDto,
  ImportTargetType,
  NotificationChannel,
  NotificationPreferenceResponseDto,
  NotificationResponseDto,
} from "@ledgerone/shared-types";
import { apiClient } from "./api-client";

interface Envelope<T> {
  data: T;
}

// Ch.85 Audit
export async function listAuditLogs(params?: {
  companyUuid?: string;
  entityType?: string;
  action?: string;
}): Promise<AuditLogResponseDto[]> {
  const response = await apiClient.get<Envelope<AuditLogResponseDto[]>>("/audit-logs", { params });
  return response.data.data;
}

// Ch.86 Notifications
export async function listNotifications(): Promise<NotificationResponseDto[]> {
  const response = await apiClient.get<Envelope<NotificationResponseDto[]>>("/notifications");
  return response.data.data;
}

export async function markNotificationRead(uuid: string): Promise<NotificationResponseDto> {
  const response = await apiClient.post<Envelope<NotificationResponseDto>>(
    `/notifications/${uuid}/read`,
  );
  return response.data.data;
}

export async function listNotificationPreferences(): Promise<NotificationPreferenceResponseDto[]> {
  const response = await apiClient.get<Envelope<NotificationPreferenceResponseDto[]>>(
    "/notifications/preferences",
  );
  return response.data.data;
}

export async function updateNotificationPreference(payload: {
  channel: NotificationChannel;
  isEnabled: boolean;
  digestEnabled: boolean;
}): Promise<NotificationPreferenceResponseDto> {
  const response = await apiClient.put<Envelope<NotificationPreferenceResponseDto>>(
    "/notifications/preferences",
    payload,
  );
  return response.data.data;
}

// Ch.87 Attachments
export async function listAttachments(companyUuid: string): Promise<AttachmentResponseDto[]> {
  const response = await apiClient.get<Envelope<AttachmentResponseDto[]>>("/attachments", {
    params: { companyUuid },
  });
  return response.data.data;
}

export async function createAttachment(payload: {
  companyUuid: string;
  entityType: string;
  entityUuid: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  requiredPermissionKey: string;
  retentionUntil?: string | null;
}): Promise<AttachmentResponseDto> {
  const response = await apiClient.post<Envelope<AttachmentResponseDto>>("/attachments", payload);
  return response.data.data;
}

export async function deleteAttachment(uuid: string): Promise<void> {
  await apiClient.delete(`/attachments/${uuid}`);
}

// Ch.88 Imports
export async function listImportJobs(companyUuid: string): Promise<ImportJobResponseDto[]> {
  const response = await apiClient.get<Envelope<ImportJobResponseDto[]>>("/imports", {
    params: { companyUuid },
  });
  return response.data.data;
}

export async function runImportJob(payload: {
  companyUuid: string;
  targetType: ImportTargetType;
  fileName: string;
  rows: Array<Record<string, unknown>>;
}): Promise<ImportJobResponseDto> {
  const response = await apiClient.post<Envelope<ImportJobResponseDto>>("/imports", payload);
  return response.data.data;
}

// Ch.89 Exports
export async function listExportLogs(companyUuid: string): Promise<ExportLogResponseDto[]> {
  const response = await apiClient.get<Envelope<ExportLogResponseDto[]>>("/exports", {
    params: { companyUuid },
  });
  return response.data.data;
}

export async function executeExport(payload: {
  companyUuid: string;
  targetType: ExportTargetType;
  format: ExportFormat;
}): Promise<ExecuteExportResultDto> {
  const response = await apiClient.post<Envelope<ExecuteExportResultDto>>("/exports", payload);
  return response.data.data;
}

// Ch.90 API Integrations
export async function listApiIntegrations(
  companyUuid: string,
): Promise<ApiIntegrationResponseDto[]> {
  const response = await apiClient.get<Envelope<ApiIntegrationResponseDto[]>>("/api-integrations", {
    params: { companyUuid },
  });
  return response.data.data;
}

export async function createApiIntegration(payload: {
  companyUuid: string;
  name: string;
  description?: string | null;
  requestedScopes: string[];
}): Promise<ApiIntegrationResponseDto> {
  const response = await apiClient.post<Envelope<ApiIntegrationResponseDto>>(
    "/api-integrations",
    payload,
  );
  return response.data.data;
}

export async function authorizeApiIntegration(
  integrationUuid: string,
  grantedScopes: string[],
): Promise<ApiIntegrationResponseDto> {
  const response = await apiClient.post<Envelope<ApiIntegrationResponseDto>>(
    `/api-integrations/${integrationUuid}/authorize`,
    { grantedScopes },
  );
  return response.data.data;
}

export async function revokeApiIntegration(
  integrationUuid: string,
  reason?: string | null,
): Promise<ApiIntegrationResponseDto> {
  const response = await apiClient.post<Envelope<ApiIntegrationResponseDto>>(
    `/api-integrations/${integrationUuid}/revoke`,
    { reason: reason ?? null },
  );
  return response.data.data;
}
