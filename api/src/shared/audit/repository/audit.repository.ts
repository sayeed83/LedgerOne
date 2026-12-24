import { randomUUID } from "crypto";
import { prisma } from "../../../database/client";
import type { AuditLog as PrismaAuditLog, Prisma } from "../../../database/generated/client";
import { AuditLog, AuditLogFilter, CreateAuditLogProps } from "../domain/entities/audit-log.entity";
import { AuditActorType } from "../domain/enums/audit.enums";
import { IAuditRepository } from "../domain/interfaces/audit-repository.interface";

function toRecord(value: Prisma.JsonValue | null): Record<string, unknown> | null {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return null;
}

function mapAuditLog(row: PrismaAuditLog): AuditLog {
  return new AuditLog(
    row.id,
    row.uuid,
    row.tenantId,
    row.companyUuid,
    row.actorUserUuid,
    row.actorType as AuditActorType,
    row.action,
    row.entityType,
    row.entityUuid,
    toRecord(row.beforeValues),
    toRecord(row.afterValues),
    row.reason,
    row.ipAddress,
    row.userAgent,
    row.retentionUntil,
    row.createdAt,
  );
}

export class PrismaAuditRepository implements IAuditRepository {
  async create(tenantId: bigint, props: CreateAuditLogProps): Promise<AuditLog> {
    const row = await prisma.auditLog.create({
      data: {
        uuid: randomUUID(),
        tenantId,
        companyUuid: props.companyUuid ?? null,
        actorUserUuid: props.actorUserUuid,
        actorType: props.actorType ?? AuditActorType.User,
        action: props.action,
        entityType: props.entityType,
        entityUuid: props.entityUuid ?? null,
        beforeValues: (props.beforeValues ?? undefined) as Prisma.InputJsonValue | undefined,
        afterValues: (props.afterValues ?? undefined) as Prisma.InputJsonValue | undefined,
        reason: props.reason ?? null,
        ipAddress: props.ipAddress ?? null,
        userAgent: props.userAgent ?? null,
        retentionUntil: props.retentionUntil ?? null,
      },
    });
    return mapAuditLog(row);
  }

  async findByUuid(tenantId: bigint, uuid: string): Promise<AuditLog | null> {
    const row = await prisma.auditLog.findFirst({ where: { tenantId, uuid } });
    return row ? mapAuditLog(row) : null;
  }

  async list(tenantId: bigint, filter: AuditLogFilter): Promise<AuditLog[]> {
    const rows = await prisma.auditLog.findMany({
      where: {
        tenantId,
        ...(filter.companyUuid ? { companyUuid: filter.companyUuid } : {}),
        ...(filter.entityType ? { entityType: filter.entityType } : {}),
        ...(filter.entityUuid ? { entityUuid: filter.entityUuid } : {}),
        ...(filter.actorUserUuid ? { actorUserUuid: filter.actorUserUuid } : {}),
        ...(filter.action ? { action: filter.action } : {}),
      },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      take: Math.min(Math.max(filter.limit ?? 100, 1), 250),
    });
    return rows.map(mapAuditLog);
  }
}
