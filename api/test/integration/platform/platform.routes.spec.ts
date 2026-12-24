import express, { NextFunction, Request, Response } from "express";
import request from "supertest";
import { createAuditRouter } from "../../../src/shared/audit";
import { AuditLog } from "../../../src/shared/audit/domain/entities/audit-log.entity";
import { AuditActorType } from "../../../src/shared/audit/domain/enums/audit.enums";
import { IAuditRepository } from "../../../src/shared/audit/domain/interfaces/audit-repository.interface";
import { createNotificationRouter } from "../../../src/shared/notification";
import {
  Notification,
  NotificationPreference,
} from "../../../src/shared/notification/domain/entities/notification.entities";
import {
  NotificationChannel,
  NotificationSeverity,
  NotificationStatus,
} from "../../../src/shared/notification/domain/enums/notification.enums";
import { INotificationRepository } from "../../../src/shared/notification/domain/interfaces/notification-repository.interface";
import {
  createApiIntegrationRouter,
  createAttachmentRouter,
  createExportRouter,
  createImportRouter,
} from "../../../src/shared/platform";
import {
  ApiIntegration,
  Attachment,
  ExportLog,
  ImportJob,
} from "../../../src/shared/platform/domain/entities/platform.entities";
import {
  ApiIntegrationStatus,
  ExportFormat,
  ExportTargetType,
  ImportJobStatus,
  ImportTargetType,
} from "../../../src/shared/platform/domain/enums/platform.enums";
import { IPlatformRepository } from "../../../src/shared/platform/domain/interfaces/platform-repository.interface";

const TENANT_ID = 1n;
const COMPANY_UUID = "11111111-1111-4111-8111-111111111111";
const USER_UUID = "22222222-2222-4222-8222-222222222222";
const ENTITY_UUID = "33333333-3333-4333-8333-333333333333";
const ATT_UUID = "44444444-4444-4444-8444-444444444444";
const INT_UUID = "55555555-5555-4555-8555-555555555555";
const NOTIF_UUID = "66666666-6666-4666-8666-666666666666";
const NOW = new Date("2026-12-24T06:00:00.000Z");

const allowAll = { hasPermission: jest.fn(async () => true) };

function buildApp() {
  const auditRepo: jest.Mocked<IAuditRepository> = {
    create: jest.fn(async (_t, p) =>
      new AuditLog(1n, "77777777-7777-4777-8777-777777777777", TENANT_ID, p.companyUuid ?? null, p.actorUserUuid, p.actorType ?? AuditActorType.User, p.action, p.entityType, p.entityUuid ?? null, p.beforeValues ?? null, p.afterValues ?? null, p.reason ?? null, p.ipAddress ?? null, p.userAgent ?? null, p.retentionUntil ?? null, NOW),
    ),
    findByUuid: jest.fn(async () => null),
    list: jest.fn(async () => [
      new AuditLog(1n, "77777777-7777-4777-8777-777777777777", TENANT_ID, COMPANY_UUID, USER_UUID, AuditActorType.User, "EXPORT_EXECUTED", "ExportLog", null, null, { rowCount: 1 }, null, null, null, null, NOW),
    ]),
  };

  const notifRepo: jest.Mocked<INotificationRepository> = {
    create: jest.fn(async (_t, p) =>
      new Notification(1n, NOTIF_UUID, TENANT_ID, p.companyUuid ?? null, p.recipientUserUuid, p.eventType, p.title, p.message, p.channel, p.severity, p.status, p.referenceType ?? null, p.referenceUuid ?? null, p.sentAt ?? null, null, null, NOW, NOW),
    ),
    findByUuid: jest.fn(async () =>
      new Notification(1n, NOTIF_UUID, TENANT_ID, COMPANY_UUID, USER_UUID, "APPROVAL", "Approve PO", "Action needed", NotificationChannel.InApp, NotificationSeverity.Urgent, NotificationStatus.Sent, null, null, NOW, null, null, NOW, NOW),
    ),
    markRead: jest.fn(async (_t, uuid, readAt) =>
      new Notification(1n, uuid, TENANT_ID, COMPANY_UUID, USER_UUID, "APPROVAL", "Approve PO", "Action needed", NotificationChannel.InApp, NotificationSeverity.Urgent, NotificationStatus.Read, null, null, NOW, readAt, null, NOW, NOW),
    ),
    listByRecipient: jest.fn(async () => []),
    listPreferences: jest.fn(async () => []),
    upsertPreference: jest.fn(async (_t, p) =>
      new NotificationPreference(1n, "88888888-8888-4888-8888-888888888888", TENANT_ID, p.userUuid, p.channel, p.isEnabled, p.digestEnabled, NOW, NOW),
    ),
  };

  const retainedAttachment = new Attachment(
    1n, ATT_UUID, TENANT_ID, COMPANY_UUID, "Invoice", ENTITY_UUID, "bill.pdf", "application/pdf", 1024, "tenant-1/invoice/bill.pdf", "sales.invoice.view", USER_UUID, new Date("2099-01-01T00:00:00.000Z"), NOW, NOW, null,
  );
  const integration = new ApiIntegration(
    1n, INT_UUID, TENANT_ID, COMPANY_UUID, "Shopify Sync", "Orders sync", "lo_cli_123", null, null, ["sales.sales_order.create"], ApiIntegrationStatus.Requested, null, null, null, null, null, NOW, NOW, null,
  );

  const platformRepo: jest.Mocked<IPlatformRepository> = {
    createAttachment: jest.fn(async (_t, p) =>
      new Attachment(1n, ATT_UUID, TENANT_ID, p.companyUuid, p.entityType, p.entityUuid, p.fileName, p.mimeType, p.sizeBytes, p.storageKey, p.requiredPermissionKey, p.uploadedByUserUuid, p.retentionUntil, NOW, NOW, null),
    ),
    findAttachmentByUuid: jest.fn(async () => retainedAttachment),
    listAttachments: jest.fn(async () => [retainedAttachment]),
    softDeleteAttachment: jest.fn(async () => undefined),
    createImportJob: jest.fn(async (_t, p) =>
      new ImportJob(1n, "99999999-9999-4999-8999-999999999999", TENANT_ID, p.companyUuid, p.targetType, p.fileName, p.status, p.totalRows, p.successRows, p.failedRows, p.errorReport, p.initiatedByUserUuid, null, p.completedAt, NOW, NOW),
    ),
    findImportJobByUuid: jest.fn(async () => null),
    listImportJobs: jest.fn(async () => []),
    createExportLog: jest.fn(async (_t, p) =>
      new ExportLog(1n, "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", TENANT_ID, p.companyUuid, p.targetType, p.format, p.dateFrom, p.dateTo, p.rowCount, p.exportedByUserUuid, NOW),
    ),
    listExportLogs: jest.fn(async () => []),
    buildExportDataset: jest.fn(async () => ({ rowCount: 1, rows: [{ name: "Acme", status: "ACTIVE" }] })),
    createApiIntegration: jest.fn(async () => integration),
    findApiIntegrationByUuid: jest.fn(async () => integration),
    listApiIntegrations: jest.fn(async () => [integration]),
    authorizeApiIntegration: jest.fn(async (_t, _u, p) =>
      new ApiIntegration(1n, INT_UUID, TENANT_ID, COMPANY_UUID, integration.name, integration.description, integration.clientId, p.secretHash, p.secretPrefix, p.grantedScopes, ApiIntegrationStatus.Active, p.authorizedByUserUuid, p.authorizedAt, null, null, null, NOW, NOW, null),
    ),
    revokeApiIntegration: jest.fn(async (_t, _u, p) =>
      new ApiIntegration(1n, INT_UUID, TENANT_ID, COMPANY_UUID, integration.name, integration.description, integration.clientId, null, null, integration.grantedScopes, ApiIntegrationStatus.Revoked, null, null, p.revokedByUserUuid, p.revokedAt, p.revocationReason, NOW, NOW, null),
    ),
  };

  const auditRecord = { record: jest.fn(async () => undefined) };
  const platformDeps = { repository: platformRepo, authorizationPermissionCheck: allowAll, auditRecord };

  const app = express();
  app.use(express.json());
  app.use((req: Request, _res: Response, next: NextFunction) => {
    req.user = { userUuid: USER_UUID, tenantId: TENANT_ID, tokenId: "tok-1" };
    req.tenantId = TENANT_ID;
    next();
  });
  app.use("/api/v1/audit-logs", createAuditRouter({ repository: auditRepo, authorizationPermissionCheck: allowAll }));
  app.use("/api/v1/notifications", createNotificationRouter({ repository: notifRepo, authorizationPermissionCheck: allowAll }));
  app.use("/api/v1/attachments", createAttachmentRouter(platformDeps));
  app.use("/api/v1/imports", createImportRouter(platformDeps));
  app.use("/api/v1/exports", createExportRouter(platformDeps));
  app.use("/api/v1/api-integrations", createApiIntegrationRouter(platformDeps));

  return { app, auditRecord };
}

describe("Part 12 — Platform routes (Ch.85–90, ADR-041)", () => {
  it("lists and records immutable Audit Logs (Ch.85)", async () => {
    const { app } = buildApp();
    const list = await request(app).get("/api/v1/audit-logs");
    expect(list.status).toBe(200);
    expect(list.body.data[0].id).toBeUndefined();

    const created = await request(app).post("/api/v1/audit-logs").send({
      companyUuid: COMPANY_UUID,
      action: "USER_REVIEWED",
      entityType: "JournalEntry",
      entityUuid: ENTITY_UUID,
    });
    expect(created.status).toBe(201);
  });

  it("redacts financial figures on SMS notifications (Ch.86.18)", async () => {
    const { app } = buildApp();
    const res = await request(app).post("/api/v1/notifications").send({
      recipientUserUuid: USER_UUID,
      eventType: "APPROVAL_REQUIRED",
      title: "PO Approval",
      message: "Please approve PO for $60,000.00",
      channel: NotificationChannel.Sms,
      severity: NotificationSeverity.Urgent,
    });
    expect(res.status).toBe(201);
    expect(res.body.data.message).toContain("[amount redacted]");
    expect(res.body.data.message).not.toContain("60,000");
  });

  it("blocks deleting an Attachment under audit retention (ATC-002)", async () => {
    const { app } = buildApp();
    const res = await request(app).delete(`/api/v1/attachments/${ATT_UUID}`);
    expect(res.status).toBe(409);
  });

  it("supports partial-success Imports with row-level error report and audit log (IMP-002/IMP-003)", async () => {
    const { app, auditRecord } = buildApp();
    const res = await request(app).post("/api/v1/imports").send({
      companyUuid: COMPANY_UUID,
      targetType: ImportTargetType.Product,
      fileName: "products.csv",
      rows: [
        { productCode: "P-100", name: "Widget A" },
        { productCode: "P-100", name: "Duplicate Widget" },
        { productCode: "", name: "Missing Code" },
      ],
    });
    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe(ImportJobStatus.Completed);
    expect(res.body.data.successRows).toBe(1);
    expect(res.body.data.failedRows).toBe(2);
    expect(res.body.data.errorReport).toHaveLength(2);
    expect(auditRecord.record).toHaveBeenCalled();
  });

  it("generates CSV Export payload and audits export (EXP-002/EXP-003)", async () => {
    const { app, auditRecord } = buildApp();
    const res = await request(app).post("/api/v1/exports").send({
      companyUuid: COMPANY_UUID,
      targetType: ExportTargetType.Customers,
      format: ExportFormat.Csv,
    });
    expect(res.status).toBe(201);
    expect(res.body.data.contentType).toBe("text/csv");
    expect(res.body.data.payload).toContain("name,status");
    expect(auditRecord.record).toHaveBeenCalled();
  });

  it("authorizes API Integration with one-time secret and immediately revokes (API-001/API-003)", async () => {
    const { app } = buildApp();
    const authRes = await request(app)
      .post(`/api/v1/api-integrations/${INT_UUID}/authorize`)
      .send({ grantedScopes: ["sales.sales_order.create", "inventory.stock.view"] });
    expect(authRes.status).toBe(200);
    expect(authRes.body.data.status).toBe(ApiIntegrationStatus.Active);
    expect(authRes.body.data.oneTimeClientSecret).toMatch(/^lo_sec_/);
    expect(authRes.body.data.secretHash).toBeUndefined();

    const revokeRes = await request(app)
      .post(`/api/v1/api-integrations/${INT_UUID}/revoke`)
      .send({ reason: "No longer needed" });
    expect(revokeRes.status).toBe(200);
    expect(revokeRes.body.data.status).toBe(ApiIntegrationStatus.Revoked);
  });
});
