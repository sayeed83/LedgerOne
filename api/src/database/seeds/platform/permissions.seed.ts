// Platform seed (04_FOLDER_STRUCTURE.md Ch.11.3) — registers every permission
// each live module declares in its manifest (03_ARCHITECTURE.md Decision
// 9.9.1, ADR-009 §2). Permissions are platform-owned reference data written
// by a system process (03_ARCHITECTURE.md Ch.4.8), so this ships to every
// environment including production. Manifests come only from
// module-registry.ts's explicit `MODULE_MANIFESTS` catalog (ADR-009 §3).
// Goes through Authorization's `registerPermission` use case, never Prisma
// directly (05_CODING_STANDARDS.md Ch.9.5): idempotent (an identical
// definition is left as-is) and non-mutating (a conflicting definition fails
// the run loudly rather than being overwritten), so it is safe to re-run.
import { MODULE_MANIFESTS } from "../../../module-registry";
import { ModuleManifest } from "../../../common/types/module-manifest.interface";
import { createAuthorizationDependencies } from "../../../shared/authorization/business/authorization.composition";
import { registerPermission, RegisterPermissionDeps } from "../../../shared/authorization/business/register-permission.service";
import { PermissionAction } from "../../../shared/authorization/domain/enums/permission-action.enum";

/**
 * Registers every permission the given manifests declare. A manifest may only
 * declare its own module's permissions (PRM-001) — one `moduleName` per
 * manifest — and the first conflict or invalid definition stops the run.
 */
export async function registerManifestPermissions(
  manifests: readonly ModuleManifest[],
  deps: RegisterPermissionDeps,
): Promise<string[]> {
  const registered: string[] = [];
  for (const manifest of manifests) {
    const moduleNames = new Set(manifest.permissions.map((permission) => permission.moduleName));
    if (moduleNames.size > 1) {
      throw new Error(`Manifest '${manifest.name}' declares permissions for more than one module (${[...moduleNames].join(", ")}) — PRM-001.`);
    }
    for (const permission of manifest.permissions) {
      await registerPermission(
        {
          permissionKey: permission.permissionKey,
          moduleName: permission.moduleName,
          resource: permission.resource,
          action: permission.action as PermissionAction,
          description: permission.description,
        },
        deps,
      );
      registered.push(permission.permissionKey);
    }
  }
  return registered;
}

export async function seed(): Promise<void> {
  const registered = await registerManifestPermissions(MODULE_MANIFESTS, createAuthorizationDependencies());
  console.log(`Registered/verified ${registered.length} module-declared permission(s).`);
}
