// Composition root (05_CODING_STANDARDS.md Ch.10.4) — the one place that
// wires concrete implementations to the interfaces every use-case service
// depends on. No DI container (Ch.10.5); plain manual construction. Not
// used by unit tests, which build their own fake `deps` (Ch.10.6) — this
// file is for the future Presentation layer to import.
import { PrismaAuthorizationRepository } from "../repository/authorization.repository";
import { IAuthorizationPermissionCheckContract, checkUserPermission } from "./check-user-permission.service";

export function createAuthorizationDependencies() {
  return {
    repository: new PrismaAuthorizationRepository(),
  };
}

/** The shape every Presentation-layer controller in this module depends on — real deps here, fakes in tests (Ch.10.6). */
export type AuthorizationDependencies = ReturnType<typeof createAuthorizationDependencies>;

/** Factory for Authorization's published permission-check contract (ADR-008, ADR-005 §5 pattern) — re-exported by `module.manifest.ts` for consumer composition roots; wired to this module's own repository here, the only place permitted to construct it (Ch.10.4). */
export function createAuthorizationPermissionCheckContract(): IAuthorizationPermissionCheckContract {
  const repository = new PrismaAuthorizationRepository();
  return {
    hasPermission: (input) => checkUserPermission(input, { repository }),
  };
}
