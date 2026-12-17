import {
  calendarDateInTimeZone,
  getCompanyCurrentDate,
  GetCompanyCurrentDateDeps,
} from "./get-company-current-date.service";
import { CompanyNotFoundError, InvalidCompanyTimeZoneError } from "../domain/errors/sales.errors";
import { createFakeClock, createFakeOrganizationCompanyTimeZoneContract } from "./test-support/fixtures";

const COMPANY_UUID = "00000000-0000-0000-0000-000000000100";

function buildDeps(now: Date, timeZone: string | null): GetCompanyCurrentDateDeps {
  const organizationCompanyTimeZone = createFakeOrganizationCompanyTimeZoneContract();
  organizationCompanyTimeZone.getCompanyTimeZone.mockResolvedValue(
    timeZone === null ? null : { companyUuid: COMPANY_UUID, timeZone },
  );
  return { organizationCompanyTimeZone, clock: createFakeClock(now) };
}

describe("calendarDateInTimeZone", () => {
  // 2026-12-31T20:00:00Z — still Dec 31 in UTC and New York, already Jan 1 in Kolkata and Tokyo.
  const instant = new Date("2026-12-31T20:00:00.000Z");

  it.each([
    ["UTC", "2026-12-31"],
    ["America/New_York", "2026-12-31"],
    ["Asia/Kolkata", "2027-01-01"],
    ["Asia/Tokyo", "2027-01-01"],
  ])("returns the local calendar date in %s", (timeZone, expected) => {
    expect(calendarDateInTimeZone(instant, timeZone, COMPANY_UUID)).toBe(expected);
  });

  it("crosses the date boundary backwards for zones behind UTC", () => {
    // 2027-01-01T03:00:00Z is Jan 1 in UTC but still Dec 31 in Los Angeles.
    expect(calendarDateInTimeZone(new Date("2027-01-01T03:00:00.000Z"), "America/Los_Angeles", COMPANY_UUID)).toBe(
      "2026-12-31",
    );
  });

  it("throws InvalidCompanyTimeZoneError for an unrecognized time zone", () => {
    expect(() => calendarDateInTimeZone(instant, "Mars/Olympus_Mons", COMPANY_UUID)).toThrow(InvalidCompanyTimeZoneError);
  });
});

describe("getCompanyCurrentDate", () => {
  it("returns today's date in the Company's time zone, using the clock and the published contract", async () => {
    const deps = buildDeps(new Date("2026-12-31T20:00:00.000Z"), "Asia/Kolkata");

    const result = await getCompanyCurrentDate({ tenantId: 1n, companyUuid: COMPANY_UUID }, deps);

    expect(result).toBe("2027-01-01");
    expect(deps.organizationCompanyTimeZone.getCompanyTimeZone).toHaveBeenCalledWith(1n, COMPANY_UUID);
  });

  it("is deterministic for a fixed clock", async () => {
    const deps = buildDeps(new Date("2026-06-15T12:00:00.000Z"), "America/New_York");

    const first = await getCompanyCurrentDate({ tenantId: 1n, companyUuid: COMPANY_UUID }, deps);
    const second = await getCompanyCurrentDate({ tenantId: 1n, companyUuid: COMPANY_UUID }, deps);

    expect(first).toBe("2026-06-15");
    expect(second).toBe(first);
  });

  it("throws CompanyNotFoundError when the contract returns null", async () => {
    const deps = buildDeps(new Date("2026-06-15T12:00:00.000Z"), null);

    await expect(getCompanyCurrentDate({ tenantId: 1n, companyUuid: COMPANY_UUID }, deps)).rejects.toThrow(
      CompanyNotFoundError,
    );
  });

  it("throws InvalidCompanyTimeZoneError when the Company's stored time zone is unrecognized", async () => {
    const deps = buildDeps(new Date("2026-06-15T12:00:00.000Z"), "Not/A_Zone");

    await expect(getCompanyCurrentDate({ tenantId: 1n, companyUuid: COMPANY_UUID }, deps)).rejects.toThrow(
      InvalidCompanyTimeZoneError,
    );
  });
});
