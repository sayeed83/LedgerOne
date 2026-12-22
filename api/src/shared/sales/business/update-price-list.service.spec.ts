import { updatePriceList, UpdatePriceListDeps } from "./update-price-list.service";
import {
  InvalidPriceListIdentityError,
  PriceListAlreadyExistsError,
  PriceListCurrencyLockedError,
  PriceListNotFoundError,
} from "../domain/errors/sales.errors";
import {
  ACTOR_USER_UUID,
  createFakeAuthorizationPermissionCheckContract,
  buildPriceList, buildPriceListLine, createFakeSalesRepository } from "./test-support/fixtures";

const NEW_CURRENCY_UUID = "00000000-0000-0000-0000-000000000901";

function buildDeps(): UpdatePriceListDeps {
  const repository = createFakeSalesRepository();
  (repository.findPriceListByUuid as jest.Mock).mockResolvedValue(buildPriceList());
  (repository.updatePriceList as jest.Mock).mockImplementation(async () => buildPriceList());
  return { repository, authorizationPermissionCheck: createFakeAuthorizationPermissionCheckContract() };
}

describe("updatePriceList", () => {
  it("throws PriceListNotFoundError for a Price List outside the tenant", async () => {
    const deps = buildDeps();
    (deps.repository.findPriceListByUuid as jest.Mock).mockResolvedValue(null);

    await expect(updatePriceList({ tenantId: 2n, userUuid: ACTOR_USER_UUID, priceListUuid: buildPriceList().uuid, name: "Retail" }, deps)).rejects.toThrow(
      PriceListNotFoundError,
    );
    expect(deps.repository.findPriceListByUuid).toHaveBeenCalledWith(2n, buildPriceList().uuid);
  });

  it("renames to a name not used by another live Price List in the Company", async () => {
    const deps = buildDeps();
    (deps.repository.findPriceListByName as jest.Mock).mockResolvedValue(null);

    await updatePriceList({ tenantId: 1n, userUuid: ACTOR_USER_UUID, priceListUuid: buildPriceList().uuid, name: "Retail", updatedBy: 7n }, deps);

    expect(deps.repository.findPriceListByName).toHaveBeenCalledWith(1n, buildPriceList().companyUuid, "Retail");
    expect(deps.repository.updatePriceList).toHaveBeenCalledWith(1n, buildPriceList().uuid, {
      name: "Retail",
      currencyUuid: undefined,
      updatedBy: 7n,
    });
  });

  it("rejects renaming to a name another live Price List in the Company uses", async () => {
    const deps = buildDeps();
    (deps.repository.findPriceListByName as jest.Mock).mockResolvedValue(
      buildPriceList({ uuid: "00000000-0000-0000-0000-000000000301", name: "Retail" }),
    );

    await expect(updatePriceList({ tenantId: 1n, userUuid: ACTOR_USER_UUID, priceListUuid: buildPriceList().uuid, name: "Retail" }, deps)).rejects.toThrow(
      PriceListAlreadyExistsError,
    );
    expect(deps.repository.updatePriceList).not.toHaveBeenCalled();
  });

  it("rejects a blank name", async () => {
    const deps = buildDeps();

    await expect(updatePriceList({ tenantId: 1n, userUuid: ACTOR_USER_UUID, priceListUuid: buildPriceList().uuid, name: " " }, deps)).rejects.toThrow(
      InvalidPriceListIdentityError,
    );
  });

  it("PRC-006: changes the Currency while the Price List has no lines", async () => {
    const deps = buildDeps();
    (deps.repository.listPriceListLines as jest.Mock).mockResolvedValue([]);

    await updatePriceList({ tenantId: 1n, userUuid: ACTOR_USER_UUID, priceListUuid: buildPriceList().uuid, currencyUuid: NEW_CURRENCY_UUID }, deps);

    expect(deps.repository.listPriceListLines).toHaveBeenCalledWith(1n, buildPriceList().id);
    expect(deps.repository.updatePriceList).toHaveBeenCalledWith(1n, buildPriceList().uuid, expect.objectContaining({ currencyUuid: NEW_CURRENCY_UUID }));
  });

  it("PRC-006: rejects a Currency change once the Price List has a line", async () => {
    const deps = buildDeps();
    (deps.repository.listPriceListLines as jest.Mock).mockResolvedValue([buildPriceListLine()]);

    await expect(
      updatePriceList({ tenantId: 1n, userUuid: ACTOR_USER_UUID, priceListUuid: buildPriceList().uuid, currencyUuid: NEW_CURRENCY_UUID }, deps),
    ).rejects.toThrow(PriceListCurrencyLockedError);
    expect(deps.repository.updatePriceList).not.toHaveBeenCalled();
  });

  it("PRC-006: resubmitting the same Currency is not a change, even with lines", async () => {
    const deps = buildDeps();

    await updatePriceList({ tenantId: 1n, userUuid: ACTOR_USER_UUID, priceListUuid: buildPriceList().uuid, currencyUuid: buildPriceList().currencyUuid }, deps);

    expect(deps.repository.listPriceListLines).not.toHaveBeenCalled();
    expect(deps.repository.updatePriceList).toHaveBeenCalled();
  });
});
