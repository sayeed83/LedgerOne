// Business layer — Organization's published cross-module contract for a
// Company's Time Zone (ADR-005 §3, 03_ARCHITECTURE.md Ch.6.6.1), needed by
// Sales for PRC-007's "current date in the Company's Time Zone"
// (00_BUSINESS_RULES.md Ch.46, Ch.8 TZ-002). Exposes only `companyUuid` and
// `timeZone` — never the Company aggregate, internal ids
// (06_DATABASE_STANDARDS.md PK-003), Prisma types, or Organization error
// classes. Published to other modules only through `module.manifest.ts`,
// wired by `createOrganizationCompanyTimeZoneContract`
// (organization.composition.ts).
//
// A missing, soft-deleted, or other-tenant Company returns `null` (ADR-005
// §7) — `findCompanyByUuid` already filters `{ tenantId, uuid, deletedAt:
// null }` (MT-002). Repository/infrastructure errors propagate unchanged.
// The stored value is returned as-is: validating it as an IANA identifier
// (Ch.8.8) at Company entry is outside this contract (ADR-005 §6).
import { IOrganizationRepository } from "../domain/interfaces/organization-repository.interface";

/** The published Company Time Zone fact (ADR-005 §3). */
export interface CompanyTimeZone {
  companyUuid: string;
  /** IANA time zone identifier (00_BUSINESS_RULES.md Ch.8.8). */
  timeZone: string;
}

/** Organization's published contract for a Company's Time Zone (ADR-005 §3). */
export interface IOrganizationCompanyTimeZoneContract {
  getCompanyTimeZone(tenantId: bigint, companyUuid: string): Promise<CompanyTimeZone | null>;
}

export interface GetCompanyTimeZoneInput {
  tenantId: bigint;
  companyUuid: string;
}

export interface GetCompanyTimeZoneDeps {
  repository: IOrganizationRepository;
}

export async function getCompanyTimeZone(
  input: GetCompanyTimeZoneInput,
  deps: GetCompanyTimeZoneDeps,
): Promise<CompanyTimeZone | null> {
  const company = await deps.repository.findCompanyByUuid(input.tenantId, input.companyUuid);
  if (!company) {
    return null;
  }
  return { companyUuid: company.uuid, timeZone: company.timeZone };
}
