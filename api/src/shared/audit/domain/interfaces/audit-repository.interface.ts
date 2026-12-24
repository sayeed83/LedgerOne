import { AuditLog, AuditLogFilter, CreateAuditLogProps } from "../entities/audit-log.entity";

export interface IAuditRepository {
  create(tenantId: bigint, props: CreateAuditLogProps): Promise<AuditLog>;
  findByUuid(tenantId: bigint, uuid: string): Promise<AuditLog | null>;
  list(tenantId: bigint, filter: AuditLogFilter): Promise<AuditLog[]>;
}
