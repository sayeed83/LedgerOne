import { getCompanyTimeZone, GetCompanyTimeZoneDeps } from "./get-company-time-zone.service";
import { buildCompany, createFakeOrganizationRepository } from "./test-support/fixtures";

function buildDeps(): GetCompanyTimeZoneDeps {
  return { repository: createFakeOrganizationRepository() };
}

describe("getCompanyTimeZone", () => {
  it("returns only companyUuid and timeZone for an existing Company", async () => {
    const deps = buildDeps();
    const company = buildCompany({ timeZone: "America/New_York" });
    (deps.repository.findCompanyByUuid as jest.Mock).mockResolvedValue(company);

    const result = await getCompanyTimeZone({ tenantId: 1n, companyUuid: company.uuid }, deps);

    expect(result).toEqual({ companyUuid: company.uuid, timeZone: "America/New_York" });
  });

  it("queries scoped to the caller's tenant and returns null when that tenant has no such Company", async () => {
    const deps = buildDeps();
    (deps.repository.findCompanyByUuid as jest.Mock).mockResolvedValue(null);

    const result = await getCompanyTimeZone({ tenantId: 2n, companyUuid: "00000000-0000-0000-0000-000000000010" }, deps);

    expect(deps.repository.findCompanyByUuid).toHaveBeenCalledWith(2n, "00000000-0000-0000-0000-000000000010");
    expect(result).toBeNull();
  });

  it("returns null for a nonexistent Company", async () => {
    const deps = buildDeps();
    (deps.repository.findCompanyByUuid as jest.Mock).mockResolvedValue(null);

    await expect(
      getCompanyTimeZone({ tenantId: 1n, companyUuid: "00000000-0000-0000-0000-000000000999" }, deps),
    ).resolves.toBeNull();
  });

  it("propagates repository errors unchanged", async () => {
    const deps = buildDeps();
    const failure = new Error("connection lost");
    (deps.repository.findCompanyByUuid as jest.Mock).mockRejectedValue(failure);

    await expect(
      getCompanyTimeZone({ tenantId: 1n, companyUuid: "00000000-0000-0000-0000-000000000010" }, deps),
    ).rejects.toBe(failure);
  });
});
