// Composition root (05_CODING_STANDARDS.md Ch.10.4) — the one place that
// wires concrete implementations to the interfaces every use-case service
// depends on. No DI container (Ch.10.5); plain manual construction. Not
// used by unit tests, which build their own fake `deps` (Ch.10.6) — this
// file is for the future Presentation layer to import.
import { PrismaOrganizationRepository } from "../repository/organization.repository";
import { IOrganizationCompanyTimeZoneContract, getCompanyTimeZone } from "./get-company-time-zone.service";

export function createOrganizationDependencies() {
  return {
    repository: new PrismaOrganizationRepository(),
  };
}

/** The shape every Presentation-layer controller in this module depends on — real deps here, fakes in tests (Ch.10.6). */
export type OrganizationDependencies = ReturnType<typeof createOrganizationDependencies>;

/** Factory for Organization's published Company Time Zone contract (ADR-005 §3/§5) — re-exported by `module.manifest.ts` for consumer composition roots; wired to this module's own repository here, the only place permitted to construct it (Ch.10.4). */
export function createOrganizationCompanyTimeZoneContract(): IOrganizationCompanyTimeZoneContract {
  const repository = new PrismaOrganizationRepository();
  return {
    getCompanyTimeZone: (tenantId, companyUuid) => getCompanyTimeZone({ tenantId, companyUuid }, { repository }),
  };
}
