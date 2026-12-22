// Business layer — Authorization's published cross-module permission-check
// contract (ADR-008, 03_ARCHITECTURE.md Ch.6.6.1): answers "does this
// authenticated user hold this permission in this tenant?" as a boolean,
// for both the Presentation fast-fail guard and the authoritative
// Business-layer re-check that 09_SECURITY_GUIDELINES.md AUTHZ-003 requires.
// Its input/output shape matches common/middleware/permission.middleware.ts's
// `PermissionChecker` port exactly.
//
// Delegates to `validateUserPermission` unchanged — no second permission
// model. Only `PermissionDeniedError` (the "not granted" outcome) becomes
// `false`; every other error, including repository/infrastructure failures,
// propagates (05_CODING_STANDARDS.md Ch.2.9). Exposes no roles, repository,
// Prisma types, or Authorization error classes. Published to other modules
// only through `module.manifest.ts`, wired by
// `createAuthorizationPermissionCheckContract` (authorization.composition.ts).
// `tenantId`/`userUuid` must come from server-side request context
// (06_DATABASE_STANDARDS.md MT-004), never from client input.
import { PermissionDeniedError } from "../domain/errors/authorization.errors";
import { validateUserPermission, ValidateUserPermissionDeps } from "./validate-user-permission.service";

/** Input to the published permission check (ADR-008). */
export interface PermissionCheckInput {
  tenantId: bigint;
  userUuid: string;
  permissionKey: string;
}

/** Authorization's published permission-check contract (ADR-008). */
export interface IAuthorizationPermissionCheckContract {
  hasPermission(input: PermissionCheckInput): Promise<boolean>;
}

export type CheckUserPermissionDeps = ValidateUserPermissionDeps;

export async function checkUserPermission(input: PermissionCheckInput, deps: CheckUserPermissionDeps): Promise<boolean> {
  try {
    await validateUserPermission(
      { tenantId: input.tenantId, userUuid: input.userUuid, permissionKey: input.permissionKey },
      deps,
    );
    return true;
  } catch (error) {
    if (error instanceof PermissionDeniedError) {
      return false;
    }
    throw error;
  }
}
