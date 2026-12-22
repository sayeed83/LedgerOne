// 03_ARCHITECTURE.md Ch.6.7 module manifest — Decision 6.8.2: Foundation
// modules follow this identically to Business Capability modules, no
// exception. The Express router this module mounts (module-registry.ts
// imports `createDefaultAuthorizationRouter` from this module's `index.ts`)
// is not a published contract in Ch.6.6.1's sense. This file is the
// module's only published surface for other modules' Business layers
// (enforced by scripts/lint/check-module-imports.ts): it re-exports exactly
// the published permission-check contract interface, its input type, and
// its factory (ADR-008, following ADR-005 §5) — never a repository, role
// internals, or an internal service/error. No Domain Event bus exists yet
// (Ch.14 infra not built), so this module emits none and subscribes to none.
//
// Note (03_ARCHITECTURE.md line 1859): this module provides the RBAC
// *mechanism* only (roles, permission assignment, checking) — it has no
// hardcoded knowledge of any other module's specific permission keys. Each
// Business module declares its own `module.resource.action` keys in its own
// documentation (e.g. shared/sales/permission-matrix.md).
import { ModuleManifest } from "../../common/types/module-manifest.interface";

export type {
  IAuthorizationPermissionCheckContract,
  PermissionCheckInput,
} from "./business/check-user-permission.service";
export { createAuthorizationPermissionCheckContract } from "./business/authorization.composition";

export const authorizationManifest: ModuleManifest = {
  name: "Authorization",
  description: "Provides the RBAC mechanism (Role, Permission, RolePermission, UserRole) and the authoritative permission-check used to gate operations.",
  // No permission keys defined for this module yet (ADR-009 §1).
  permissions: [],
  publishes: {
    contracts: ["IAuthorizationPermissionCheckContract"],
    events: [],
  },
  consumes: {
    contracts: [],
    events: [],
  },
};

export default authorizationManifest;
