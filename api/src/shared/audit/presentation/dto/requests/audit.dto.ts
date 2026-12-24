import { z } from "zod";
import { AuditActorType } from "../../../domain/enums/audit.enums";

export const auditLogUuidParamSchema = z.object({
  auditLogUuid: z.string().uuid(),
});

export const listAuditLogsQuerySchema = z.object({
  companyUuid: z.string().uuid().optional(),
  entityType: z.string().trim().min(1).max(80).optional(),
  entityUuid: z.string().uuid().optional(),
  actorUserUuid: z.string().uuid().optional(),
  action: z.string().trim().min(1).max(100).optional(),
  limit: z.coerce.number().int().min(1).max(250).optional(),
});

export const recordAuditLogRequestSchema = z.object({
  companyUuid: z.string().uuid().nullable().optional(),
  actorType: z.nativeEnum(AuditActorType).optional(),
  action: z.string().trim().min(1).max(100),
  entityType: z.string().trim().min(1).max(80),
  entityUuid: z.string().uuid().nullable().optional(),
  beforeValues: z.record(z.unknown()).nullable().optional(),
  afterValues: z.record(z.unknown()).nullable().optional(),
  reason: z.string().trim().max(500).nullable().optional(),
  retentionUntil: z.string().datetime().nullable().optional(),
});
