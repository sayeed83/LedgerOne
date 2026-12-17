// 03_ARCHITECTURE.md Ch.6.7 module manifest — Decision 6.8.2: Foundation
// modules follow this identically to Business Capability modules, no
// exception. The Express router this module mounts (module-registry.ts
// imports `createDefaultOrganizationRouter` from this module's `index.ts`)
// is not a published contract in Ch.6.6.1's sense. This file is the
// module's only published surface for other modules' Business layers
// (enforced by scripts/lint/check-module-imports.ts): it re-exports exactly
// the published contract interface, its output type, and its factory
// (ADR-005 §3/§5) — never a repository, aggregate, or internal service. No
// Domain Event bus exists yet (Ch.14 infra not built), so this module emits
// none and subscribes to none.
import { ModuleManifest } from "../../common/types/module-manifest.interface";

export type {
  IOrganizationCompanyTimeZoneContract,
  CompanyTimeZone,
} from "./business/get-company-time-zone.service";
export { createOrganizationCompanyTimeZoneContract } from "./business/organization.composition";

export const organizationManifest: ModuleManifest = {
  name: "Organization",
  description: "Owns the Tenant aggregate root and the Company/Branch/Department hierarchy beneath it.",
  // No permission keys defined for this module yet (ADR-009 §1).
  permissions: [],
  publishes: {
    contracts: ["IOrganizationCompanyTimeZoneContract"],
    events: [],
  },
  consumes: {
    contracts: [],
    events: [],
  },
};

export default organizationManifest;
