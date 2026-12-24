import { AuditLog } from "../../../domain/entities/audit-log.entity";

export function toAuditLogResponse(log: AuditLog) {
  return {
    uuid: log.uuid,
    companyUuid: log.companyUuid,
    actorUserUuid: log.actorUserUuid,
    actorType: log.actorType,
    action: log.action,
    entityType: log.entityType,
    entityUuid: log.entityUuid,
    beforeValues: log.beforeValues,
    afterValues: log.afterValues,
    reason: log.reason,
    ipAddress: log.ipAddress,
    userAgent: log.userAgent,
    retentionUntil: log.retentionUntil ? log.retentionUntil.toISOString() : null,
    createdAt: log.createdAt.toISOString(),
  };
}
