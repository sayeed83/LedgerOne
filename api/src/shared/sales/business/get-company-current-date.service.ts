// Business layer — the Company-local current calendar date (ADR-005 §6),
// the "current date" Price List PRC-007 measures against
// (00_BUSINESS_RULES.md Ch.46.7, Ch.8 TZ-002: the authoritative date is the
// Company's Time Zone, never the server's or the User's). The Time Zone comes
// only from Organization's published contract (ADR-005 §3/§5) — never a
// direct Organization import or query. Contains no Price List rule.
//
// Lives in Sales until a second module needs it, then moves to
// `common/utils/` (04_FOLDER_STRUCTURE.md Ch.9.11). Uses the built-in
// `Intl.DateTimeFormat` — no new package (02_TECH_STACK.md is frozen).
import type { IOrganizationCompanyTimeZoneContract } from "../../organization/module.manifest";
import { IClock } from "../domain/interfaces/clock.interface";
import { CompanyNotFoundError, InvalidCompanyTimeZoneError } from "../domain/errors/sales.errors";

/**
 * The calendar date (ISO `YYYY-MM-DD`) of `instant` as observed in the IANA
 * `timeZone`. Throws `InvalidCompanyTimeZoneError` when `timeZone` is not a
 * recognized identifier (`Intl` raises `RangeError`) — never falls back to
 * another zone (ADR-005 §6).
 */
export function calendarDateInTimeZone(instant: Date, timeZone: string, companyUuid: string): string {
  let formatter: Intl.DateTimeFormat;
  try {
    formatter = new Intl.DateTimeFormat("en-US", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" });
  } catch (error) {
    if (error instanceof RangeError) {
      throw new InvalidCompanyTimeZoneError(companyUuid, timeZone);
    }
    throw error;
  }
  const parts = formatter.formatToParts(instant);
  const part = (type: Intl.DateTimeFormatPartTypes): string => parts.find((p) => p.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export interface GetCompanyCurrentDateInput {
  tenantId: bigint;
  companyUuid: string;
}

export interface GetCompanyCurrentDateDeps {
  organizationCompanyTimeZone: IOrganizationCompanyTimeZoneContract;
  clock: IClock;
}

/** Today's date (ISO `YYYY-MM-DD`) in the Company's Time Zone. Throws `CompanyNotFoundError` when the contract returns `null` (ADR-005 §7). */
export async function getCompanyCurrentDate(
  input: GetCompanyCurrentDateInput,
  deps: GetCompanyCurrentDateDeps,
): Promise<string> {
  const company = await deps.organizationCompanyTimeZone.getCompanyTimeZone(input.tenantId, input.companyUuid);
  if (!company) {
    throw new CompanyNotFoundError(input.companyUuid);
  }
  return calendarDateInTimeZone(deps.clock.now(), company.timeZone, company.companyUuid);
}
