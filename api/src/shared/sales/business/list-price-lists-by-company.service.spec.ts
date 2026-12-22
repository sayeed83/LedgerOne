import { listPriceListsByCompany } from "./list-price-lists-by-company.service";
import { PRICE_LIST_PERMISSIONS } from "./price-list-authorization";
import { PermissionDeniedError } from "../domain/errors/sales.errors";
import {
  ACTOR_USER_UUID,
  buildPriceList,
  createFakeAuthorizationPermissionCheckContract,
  createFakeSalesRepository,
} from "./test-support/fixtures";

describe("listPriceListsByCompany", () => {
  it("lists the Company's Price Lists when caller has sales.price_list.view", async () => {
    const repository = createFakeSalesRepository();
    const priceList = buildPriceList();
    (repository.listPriceListsByCompany as jest.Mock).mockResolvedValue([priceList]);
    const authorizationPermissionCheck = createFakeAuthorizationPermissionCheckContract([PRICE_LIST_PERMISSIONS.view]);

    const result = await listPriceListsByCompany(
      { tenantId: 1n, userUuid: ACTOR_USER_UUID, companyUuid: priceList.companyUuid },
      { repository, authorizationPermissionCheck },
    );

    expect(result).toEqual([priceList]);
    expect(repository.listPriceListsByCompany).toHaveBeenCalledWith(1n, priceList.companyUuid);
  });

  it("denies access before hitting the repository when caller lacks sales.price_list.view", async () => {
    const repository = createFakeSalesRepository();
    const authorizationPermissionCheck = createFakeAuthorizationPermissionCheckContract([]);

    await expect(
      listPriceListsByCompany(
        { tenantId: 1n, userUuid: ACTOR_USER_UUID, companyUuid: buildPriceList().companyUuid },
        { repository, authorizationPermissionCheck },
      ),
    ).rejects.toThrow(PermissionDeniedError);
    expect(repository.listPriceListsByCompany).not.toHaveBeenCalled();
  });
});
