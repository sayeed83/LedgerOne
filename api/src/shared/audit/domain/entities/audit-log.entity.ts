import { AuditActorType } from "../enums/audit.enums";

export class AuditLog {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly companyUuid: string | null,
    public readonly actorUserUuid: string,
    public readonly actorType: AuditActorType,
    public readonly action: string,
    public readonly entityType: string,
    public readonly entityUuid: string | null,
    public readonly beforeValues: Record<string, unknown> | null,
    public readonly afterValues: Record<string, unknown> | null,
    public readonly reason: string | null,
    public readonly ipAddress: string | null,
    public readonly userAgent: string | null,
    public readonly retentionUntil: Date | null,
    public readonly createdAt: Date,
  ) {}
}

export interface CreateAuditLogProps {
  companyUuid?: string | null;
  actorUserUuid: string;
  actorType?: AuditActorType;
  action: string;
  entityType: string;
  entityUuid?: string | null;
  beforeValues?: Record<string, unknown> | null;
  afterValues?: Record<string, unknown> | null;
  reason?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  retentionUntil?: Date | null;
}

export interface AuditLogFilter {
  companyUuid?: string;
  entityType?: string;
  entityUuid?: string;
  actorUserUuid?: string;
  action?: string;
  limit?: number;
}
