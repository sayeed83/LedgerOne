import { getPriceList } from "./get-price-list.service";
import { PRICE_LIST_PERMISSIONS } from "./price-list-authorization";
import { PermissionDeniedError, PriceListNotFoundError } from "../domain/errors/sales.errors";
import {
  ACTOR_USER_UUID,
  buildPriceList,
  createFakeAuthorizationPermissionCheckContract,
  createFakeSalesRepository,
} from "./test-support/fixtures";

describe("getPriceList", () => {
  it("returns the Price List when caller has sales.price_list.view", async () => {
    const repository = createFakeSalesRepository();
    const priceList = buildPriceList();
    (repository.findPriceListByUuid as jest.Mock).mockResolvedValue(priceList);
    const authorizationPermissionCheck = createFakeAuthorizationPermissionCheckContract([PRICE_LIST_PERMISSIONS.view]);

    const result = await getPriceList(
      { tenantId: 1n, userUuid: ACTOR_USER_UUID, priceListUuid: priceList.uuid },
      { repository, authorizationPermissionCheck },
    );

    expect(result).toBe(priceList);
    expect(repository.findPriceListByUuid).toHaveBeenCalledWith(1n, priceList.uuid);
  });

  it("throws PriceListNotFoundError when missing under the tenant", async () => {
    const repository = createFakeSalesRepository();
    (repository.findPriceListByUuid as jest.Mock).mockResolvedValue(null);
    const authorizationPermissionCheck = createFakeAuthorizationPermissionCheckContract([PRICE_LIST_PERMISSIONS.view]);

    await expect(
      getPriceList(
        { tenantId: 1n, userUuid: ACTOR_USER_UUID, priceListUuid: buildPriceList().uuid },
        { repository, authorizationPermissionCheck },
      ),
    ).rejects.toThrow(PriceListNotFoundError);
  });

  it("denies access before hitting the repository when caller lacks sales.price_list.view", async () => {
    const repository = createFakeSalesRepository();
    const authorizationPermissionCheck = createFakeAuthorizationPermissionCheckContract([]);

    await expect(
      getPriceList(
        { tenantId: 1n, userUuid: ACTOR_USER_UUID, priceListUuid: buildPriceList().uuid },
        { repository, authorizationPermissionCheck },
      ),
    ).rejects.toThrow(PermissionDeniedError);
    expect(repository.findPriceListByUuid).not.toHaveBeenCalled();
  });
});
