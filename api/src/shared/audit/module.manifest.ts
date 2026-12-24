// 03_ARCHITECTURE.md Ch.6.7 module manifest for Audit (Ch.85, ADR-041).
import { ModuleManifest } from "../../common/types/module-manifest.interface";
import { AuditActorType } from "./domain/enums/audit.enums";
import { recordAuditEntryInternal } from "./business/audit.service";
import { PrismaAuditRepository } from "./repository/audit.repository";

export interface RecordAuditInput {
  tenantId: bigint;
  companyUuid?: string | null;
  actorUserUuid: string;
  actorType?: AuditActorType;
  action: string;
  entityType: string;
  entityUuid?: string | null;
  beforeValues?: Record<string, unknown> | null;
  afterValues?: Record<string, unknown> | null;
  reason?: string | null;
  retentionUntil?: Date | null;
}

export interface IAuditRecordContract {
  record(input: RecordAuditInput): Promise<void>;
}

export function createAuditRecordContract(): IAuditRecordContract {
  const repository = new PrismaAuditRepository();
  return {
    async record(input: RecordAuditInput): Promise<void> {
      await recordAuditEntryInternal(input.tenantId, input, repository);
    },
  };
}

export const auditManifest: ModuleManifest = {
  name: "Audit",
  description: "Immutable platform-wide Audit Logs (Ch.85, AUD-101–AUD-104).",
  permissions: [
    {
      permissionKey: "audit.log.view",
      moduleName: "audit",
      resource: "log",
      action: "VIEW",
      description: "View immutable Audit Log entries.",
    },
    {
      permissionKey: "audit.log.record",
      moduleName: "audit",
      resource: "log",
      action: "CREATE",
      description: "Record explicit Audit Log entries.",
    },
  ],
  publishes: {
    contracts: ["IAuditRecordContract"],
    events: [],
  },
  consumes: {
    contracts: ["IAuthorizationPermissionCheckContract"],
    events: [],
  },
};

export default auditManifest;
