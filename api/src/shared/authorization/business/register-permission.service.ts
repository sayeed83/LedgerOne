// Business layer — registers a module-declared Permission definition
// (ADR-009 §2/§4). Generic: Authorization has no knowledge of any module's
// keys (03_ARCHITECTURE.md Decision 9.9.1) — it registers whatever valid
// definition it is given. Called only by the platform permissions seed
// (`database/seeds/platform/permissions.seed.ts`), never by another module's
// Business layer; registration is not part of the ADR-008 permission-check
// contract.
//
// Idempotent and non-mutating:
//   - no Permission with the key  → create it;
//   - identical definition exists → return it, no duplicate;
//   - different definition exists → PermissionDefinitionConflictError — the
//     registered definition is never overwritten or silently updated.
import { IAuthorizationRepository } from "../domain/interfaces/authorization-repository.interface";
import { Permission } from "../domain/entities/permission.entity";
import { PermissionAction } from "../domain/enums/permission-action.enum";
import {
  InvalidPermissionDefinitionError,
  PermissionDefinitionConflictError,
} from "../domain/errors/authorization.errors";

/** One snake_case key segment (03_ARCHITECTURE.md Ch.9.5 naming table). */
const KEY_SEGMENT = /^[a-z][a-z0-9_]*$/;

export interface RegisterPermissionInput {
  permissionKey: string;
  moduleName: string;
  resource: string;
  action: PermissionAction;
  description: string;
}

export interface RegisterPermissionDeps {
  repository: IAuthorizationRepository;
}

function assertValidDefinition(input: RegisterPermissionInput): void {
  const segments = input.permissionKey.split(".");
  if (segments.length !== 3 || !segments.every((segment) => KEY_SEGMENT.test(segment))) {
    throw new InvalidPermissionDefinitionError(input.permissionKey, "key must be three snake_case segments, module.resource.action");
  }
  if (segments[0] !== input.moduleName) {
    throw new InvalidPermissionDefinitionError(input.permissionKey, `moduleName '${input.moduleName}' does not match the key`);
  }
  if (segments[1] !== input.resource) {
    throw new InvalidPermissionDefinitionError(input.permissionKey, `resource '${input.resource}' does not match the key`);
  }
  if (!(Object.values(PermissionAction) as string[]).includes(input.action)) {
    throw new InvalidPermissionDefinitionError(input.permissionKey, `action '${input.action}' is not a PRM-002 category`);
  }
  if (input.description.trim() === "") {
    throw new InvalidPermissionDefinitionError(input.permissionKey, "description is required");
  }
}

function isSameDefinition(existing: Permission, input: RegisterPermissionInput): boolean {
  return (
    existing.moduleName === input.moduleName &&
    existing.resource === input.resource &&
    existing.action === input.action &&
    existing.description === input.description
  );
}

export async function registerPermission(input: RegisterPermissionInput, deps: RegisterPermissionDeps): Promise<Permission> {
  assertValidDefinition(input);

  const existing = await deps.repository.findPermissionByKey(input.permissionKey);
  if (existing) {
    if (!isSameDefinition(existing, input)) {
      throw new PermissionDefinitionConflictError(input.permissionKey);
    }
    return existing;
  }

  return deps.repository.createPermission({
    permissionKey: input.permissionKey,
    moduleName: input.moduleName,
    resource: input.resource,
    action: input.action,
    description: input.description,
  });
}
