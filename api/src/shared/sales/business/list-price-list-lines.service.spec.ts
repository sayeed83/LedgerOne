import { listPriceListLines } from "./list-price-list-lines.service";
import { PRICE_LIST_PERMISSIONS } from "./price-list-authorization";
import { PermissionDeniedError, PriceListNotFoundError } from "../domain/errors/sales.errors";
import {
  ACTOR_USER_UUID,
  buildPriceList,
  buildPriceListLine,
  createFakeAuthorizationPermissionCheckContract,
  createFakeSalesRepository,
} from "./test-support/fixtures";

describe("listPriceListLines", () => {
  it("lists lines for the Price List (optionally filtered by productUuid)", async () => {
    const repository = createFakeSalesRepository();
    const priceList = buildPriceList();
    const line = buildPriceListLine();
    (repository.findPriceListByUuid as jest.Mock).mockResolvedValue(priceList);
    (repository.listPriceListLines as jest.Mock).mockResolvedValue([line]);
    const authorizationPermissionCheck = createFakeAuthorizationPermissionCheckContract([PRICE_LIST_PERMISSIONS.view]);

    const result = await listPriceListLines(
      { tenantId: 1n, userUuid: ACTOR_USER_UUID, priceListUuid: priceList.uuid, productUuid: line.productUuid },
      { repository, authorizationPermissionCheck },
    );

    expect(result).toEqual([line]);
    expect(repository.listPriceListLines).toHaveBeenCalledWith(1n, priceList.id, line.productUuid);
  });

  it("throws PriceListNotFoundError when the Price List does not exist", async () => {
    const repository = createFakeSalesRepository();
    (repository.findPriceListByUuid as jest.Mock).mockResolvedValue(null);
    const authorizationPermissionCheck = createFakeAuthorizationPermissionCheckContract([PRICE_LIST_PERMISSIONS.view]);

    await expect(
      listPriceListLines(
        { tenantId: 1n, userUuid: ACTOR_USER_UUID, priceListUuid: buildPriceList().uuid },
        { repository, authorizationPermissionCheck },
      ),
    ).rejects.toThrow(PriceListNotFoundError);
    expect(repository.listPriceListLines).not.toHaveBeenCalled();
  });

  it("denies access before hitting the repository when caller lacks sales.price_list.view", async () => {
    const repository = createFakeSalesRepository();
    const authorizationPermissionCheck = createFakeAuthorizationPermissionCheckContract([]);

    await expect(
      listPriceListLines(
        { tenantId: 1n, userUuid: ACTOR_USER_UUID, priceListUuid: buildPriceList().uuid },
        { repository, authorizationPermissionCheck },
      ),
    ).rejects.toThrow(PermissionDeniedError);
    expect(repository.findPriceListByUuid).not.toHaveBeenCalled();
  });
});
