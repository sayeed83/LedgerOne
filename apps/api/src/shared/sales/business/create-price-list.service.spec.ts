import { createPriceList, CreatePriceListDeps } from "./create-price-list.service";
import {
  CompanyNotFoundError,
  InvalidPriceListIdentityError,
  PriceListAlreadyExistsError,
} from "../domain/errors/sales.errors";
import {
  ACTOR_USER_UUID,
  createFakeAuthorizationPermissionCheckContract,
  buildPriceList,
  createFakeOrganizationCompanyTimeZoneContract,
  createFakeSalesRepository,
} from "./test-support/fixtures";

const COMPANY_UUID = "00000000-0000-0000-0000-000000000100";
const OTHER_COMPANY_UUID = "00000000-0000-0000-0000-000000000101";
const CURRENCY_UUID = "00000000-0000-0000-0000-000000000900";

function buildDeps(): CreatePriceListDeps {
  const organizationCompanyTimeZone = createFakeOrganizationCompanyTimeZoneContract();
  organizationCompanyTimeZone.getCompanyTimeZone.mockImplementation(async (_tenantId, companyUuid) => ({
    companyUuid,
    timeZone: "UTC",
  }));
  return {
    repository: createFakeSalesRepository(),
    organizationCompanyTimeZone,
    authorizationPermissionCheck: createFakeAuthorizationPermissionCheckContract(),
  };
}

describe("createPriceList", () => {
  it("creates a Price List with Company, name, and Currency", async () => {
    const deps = buildDeps();
    (deps.repository.findPriceListByName as jest.Mock).mockResolvedValue(null);
    const created = buildPriceList();
    (deps.repository.createPriceList as jest.Mock).mockResolvedValue(created);

    const result = await createPriceList(
      { tenantId: 1n, userUuid: ACTOR_USER_UUID, companyUuid: COMPANY_UUID, name: "Wholesale", currencyUuid: CURRENCY_UUID, createdBy: 7n },
      deps,
    );

    expect(result).toBe(created);
    expect(deps.repository.createPriceList).toHaveBeenCalledWith(1n, {
      companyUuid: COMPANY_UUID,
      name: "Wholesale",
      currencyUuid: CURRENCY_UUID,
      createdBy: 7n,
    });
  });

  it("rejects a name already used by a live Price List in the same Company", async () => {
    const deps = buildDeps();
    (deps.repository.findPriceListByName as jest.Mock).mockResolvedValue(buildPriceList());

    await expect(
      createPriceList({ tenantId: 1n, userUuid: ACTOR_USER_UUID, companyUuid: COMPANY_UUID, name: "Wholesale", currencyUuid: CURRENCY_UUID }, deps),
    ).rejects.toThrow(PriceListAlreadyExistsError);
    expect(deps.repository.createPriceList).not.toHaveBeenCalled();
  });

  it("allows the same name in a different Company (uniqueness is per Company)", async () => {
    const deps = buildDeps();
    (deps.repository.findPriceListByName as jest.Mock).mockResolvedValue(null);
    (deps.repository.createPriceList as jest.Mock).mockResolvedValue(buildPriceList({ companyUuid: OTHER_COMPANY_UUID }));

    await createPriceList({ tenantId: 1n, userUuid: ACTOR_USER_UUID, companyUuid: OTHER_COMPANY_UUID, name: "Wholesale", currencyUuid: CURRENCY_UUID }, deps);

    expect(deps.repository.findPriceListByName).toHaveBeenCalledWith(1n, OTHER_COMPANY_UUID, "Wholesale");
    expect(deps.repository.createPriceList).toHaveBeenCalled();
  });

  it("allows reusing the name of a soft-deleted Price List (the live-row lookup excludes deleted rows)", async () => {
    const deps = buildDeps();
    (deps.repository.findPriceListByName as jest.Mock).mockResolvedValue(null);
    (deps.repository.createPriceList as jest.Mock).mockResolvedValue(buildPriceList());

    await expect(
      createPriceList({ tenantId: 1n, userUuid: ACTOR_USER_UUID, companyUuid: COMPANY_UUID, name: "Wholesale", currencyUuid: CURRENCY_UUID }, deps),
    ).resolves.toBeDefined();
  });

  it.each([
    ["name", { name: "  ", currencyUuid: CURRENCY_UUID }],
    ["currencyUuid", { name: "Wholesale", currencyUuid: "" }],
  ])("rejects a blank %s", async (_field, identity) => {
    const deps = buildDeps();

    await expect(createPriceList({ tenantId: 1n, userUuid: ACTOR_USER_UUID, companyUuid: COMPANY_UUID, ...identity }, deps)).rejects.toThrow(
      InvalidPriceListIdentityError,
    );
    expect(deps.repository.createPriceList).not.toHaveBeenCalled();
  });

  it("rejects a Company that does not exist for the tenant", async () => {
    const deps = buildDeps();
    (deps.organizationCompanyTimeZone.getCompanyTimeZone as jest.Mock).mockResolvedValue(null);

    await expect(
      createPriceList({ tenantId: 2n, userUuid: ACTOR_USER_UUID, companyUuid: COMPANY_UUID, name: "Wholesale", currencyUuid: CURRENCY_UUID }, deps),
    ).rejects.toThrow(CompanyNotFoundError);
    expect(deps.organizationCompanyTimeZone.getCompanyTimeZone).toHaveBeenCalledWith(2n, COMPANY_UUID);
    expect(deps.repository.createPriceList).not.toHaveBeenCalled();
  });
});
