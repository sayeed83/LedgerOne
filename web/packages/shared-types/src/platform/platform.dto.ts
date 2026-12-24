export enum AuditActorType {
  User = "USER",
  System = "SYSTEM",
  ApiIntegration = "API_INTEGRATION",
}

export enum NotificationChannel {
  InApp = "IN_APP",
  Email = "EMAIL",
  Sms = "SMS",
}

export enum NotificationSeverity {
  Info = "INFO",
  ActionRequired = "ACTION_REQUIRED",
  Urgent = "URGENT",
}

export enum NotificationStatus {
  Pending = "PENDING",
  Sent = "SENT",
  Read = "READ",
  Failed = "FAILED",
}

export enum ImportTargetType {
  Product = "PRODUCT",
  Customer = "CUSTOMER",
  Vendor = "VENDOR",
  OpeningBalance = "OPENING_BALANCE",
}

export enum ImportJobStatus {
  Uploaded = "UPLOADED",
  Validated = "VALIDATED",
  Processing = "PROCESSING",
  Completed = "COMPLETED",
  Failed = "FAILED",
}

export enum ExportTargetType {
  FinancialOverview = "FINANCIAL_OVERVIEW",
  OperationalReport = "OPERATIONAL_REPORT",
  Customers = "CUSTOMERS",
  Vendors = "VENDORS",
  Invoices = "INVOICES",
  Employees = "EMPLOYEES",
  GstSummary = "GST_SUMMARY",
}

export enum ExportFormat {
  Csv = "CSV",
  Json = "JSON",
  Pdf = "PDF",
}

export enum ApiIntegrationStatus {
  Requested = "REQUESTED",
  Authorized = "AUTHORIZED",
  Active = "ACTIVE",
  Revoked = "REVOKED",
}

export interface AuditLogResponseDto {
  uuid: string;
  companyUuid: string | null;
  actorUserUuid: string;
  actorType: AuditActorType;
  action: string;
  entityType: string;
  entityUuid: string | null;
  beforeValues: Record<string, unknown> | null;
  afterValues: Record<string, unknown> | null;
  reason: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  retentionUntil: string | null;
  createdAt: string;
}

export interface NotificationResponseDto {
  uuid: string;
  companyUuid: string | null;
  recipientUserUuid: string;
  eventType: string;
  title: string;
  message: string;
  channel: NotificationChannel;
  severity: NotificationSeverity;
  status: NotificationStatus;
  referenceType: string | null;
  referenceUuid: string | null;
  sentAt: string | null;
  readAt: string | null;
  failureReason: string | null;
  createdAt: string;
}

export interface NotificationPreferenceResponseDto {
  uuid: string;
  userUuid: string;
  channel: NotificationChannel;
  isEnabled: boolean;
  digestEnabled: boolean;
  updatedAt: string;
}

export interface AttachmentResponseDto {
  uuid: string;
  companyUuid: string;
  entityType: string;
  entityUuid: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  storageKey: string;
  requiredPermissionKey: string;
  uploadedByUserUuid: string;
  retentionUntil: string | null;
  createdAt: string;
}

export interface ImportRowErrorDto {
  rowNumber: number;
  field: string;
  message: string;
}

export interface ImportJobResponseDto {
  uuid: string;
  companyUuid: string;
  targetType: ImportTargetType;
  fileName: string;
  status: ImportJobStatus;
  totalRows: number;
  successRows: number;
  failedRows: number;
  errorReport: ImportRowErrorDto[];
  initiatedByUserUuid: string;
  approvedByUserUuid: string | null;
  completedAt: string | null;
  createdAt: string;
}

export interface ExportLogResponseDto {
  uuid: string;
  companyUuid: string;
  targetType: ExportTargetType;
  format: ExportFormat;
  dateFrom: string | null;
  dateTo: string | null;
  rowCount: number;
  exportedByUserUuid: string;
  createdAt: string;
}

export interface ExecuteExportResultDto {
  log: ExportLogResponseDto;
  contentType: string;
  payload: string;
}

export interface ApiIntegrationResponseDto {
  uuid: string;
  companyUuid: string;
  name: string;
  description: string | null;
  clientId: string;
  secretPrefix: string | null;
  grantedScopes: string[];
  status: ApiIntegrationStatus;
  authorizedByUserUuid: string | null;
  authorizedAt: string | null;
  revokedByUserUuid: string | null;
  revokedAt: string | null;
  revocationReason: string | null;
  createdAt: string;
  updatedAt: string;
  oneTimeClientSecret?: string;
}
