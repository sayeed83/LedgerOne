import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { AuditLog, AuditLogFilter, CreateAuditLogProps } from "../domain/entities/audit-log.entity";
import { AuditLogNotFoundError, AuditValidationError } from "../domain/errors/audit.errors";
import { IAuditRepository } from "../domain/interfaces/audit-repository.interface";
import { AUDIT_PERMISSIONS, requireAuditPermission } from "./audit-authorization";

export interface AuditServiceDeps {
  repository: IAuditRepository;
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
}

export async function recordAuditEntryInternal(
  tenantId: bigint,
  props: CreateAuditLogProps,
  repository: IAuditRepository,
): Promise<AuditLog> {
  const action = props.action.trim();
  const entityType = props.entityType.trim();
  if (!action) throw new AuditValidationError("Audit action is required.");
  if (!entityType) throw new AuditValidationError("Audit entityType is required.");
  return repository.create(tenantId, {
    ...props,
    action,
    entityType,
    reason: props.reason?.trim() || null,
  });
}

export async function recordAuditLog(
  input: { tenantId: bigint; userUuid: string } & CreateAuditLogProps,
  deps: AuditServiceDeps,
): Promise<AuditLog> {
  await requireAuditPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    AUDIT_PERMISSIONS.record,
  );
  return recordAuditEntryInternal(input.tenantId, input, deps.repository);
}

export async function getAuditLog(
  input: { tenantId: bigint; userUuid: string; auditLogUuid: string },
  deps: AuditServiceDeps,
): Promise<AuditLog> {
  await requireAuditPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    AUDIT_PERMISSIONS.view,
  );
  const entry = await deps.repository.findByUuid(input.tenantId, input.auditLogUuid);
  if (!entry) throw new AuditLogNotFoundError(input.auditLogUuid);
  return entry;
}

export async function listAuditLogs(
  input: { tenantId: bigint; userUuid: string } & AuditLogFilter,
  deps: AuditServiceDeps,
): Promise<AuditLog[]> {
  await requireAuditPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    AUDIT_PERMISSIONS.view,
  );
  return deps.repository.list(input.tenantId, input);
}
