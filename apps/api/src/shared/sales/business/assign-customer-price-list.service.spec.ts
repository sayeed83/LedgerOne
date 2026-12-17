import { assignCustomerPriceList, AssignCustomerPriceListDeps } from "./assign-customer-price-list.service";
import {
  CustomerNotFoundError,
  CustomerPriceListCompanyMismatchError,
  PriceListNotFoundError,
} from "../domain/errors/sales.errors";
import {
  ACTOR_USER_UUID,
  createFakeAuthorizationPermissionCheckContract,
  buildCustomer, buildPriceList, createFakeSalesRepository } from "./test-support/fixtures";

const OTHER_COMPANY_UUID = "00000000-0000-0000-0000-000000000101";

function buildDeps(): AssignCustomerPriceListDeps {
  const repository = createFakeSalesRepository();
  (repository.findCustomerByUuid as jest.Mock).mockResolvedValue(buildCustomer());
  (repository.findPriceListByUuid as jest.Mock).mockResolvedValue(buildPriceList());
  (repository.updateCustomer as jest.Mock).mockImplementation(async (_t, _u, props) => buildCustomer({ priceListId: props.priceListId }));
  return { repository, authorizationPermissionCheck: createFakeAuthorizationPermissionCheckContract() };
}

describe("assignCustomerPriceList (PRC-005)", () => {
  it("assigns a Price List of the Customer's own Company", async () => {
    const deps = buildDeps();

    const result = await assignCustomerPriceList(
      { tenantId: 1n, userUuid: ACTOR_USER_UUID, customerUuid: buildCustomer().uuid, priceListUuid: buildPriceList().uuid, updatedBy: 7n },
      deps,
    );

    expect(result.priceListId).toBe(10n);
    expect(deps.repository.updateCustomer).toHaveBeenCalledWith(1n, buildCustomer().uuid, { priceListId: 10n, updatedBy: 7n });
  });

  it("clears the assignment with a null Price List", async () => {
    const deps = buildDeps();
    (deps.repository.findCustomerByUuid as jest.Mock).mockResolvedValue(buildCustomer({ priceListId: 10n }));

    const result = await assignCustomerPriceList({ tenantId: 1n, userUuid: ACTOR_USER_UUID, customerUuid: buildCustomer().uuid, priceListUuid: null }, deps);

    expect(result.priceListId).toBeNull();
    expect(deps.repository.findPriceListByUuid).not.toHaveBeenCalled();
    expect(deps.repository.updateCustomer).toHaveBeenCalledWith(1n, buildCustomer().uuid, { priceListId: null, updatedBy: null });
  });

  it("PRC-004: rejects a Price List of another Company", async () => {
    const deps = buildDeps();
    (deps.repository.findPriceListByUuid as jest.Mock).mockResolvedValue(buildPriceList({ companyUuid: OTHER_COMPANY_UUID }));

    await expect(
      assignCustomerPriceList({ tenantId: 1n, userUuid: ACTOR_USER_UUID, customerUuid: buildCustomer().uuid, priceListUuid: buildPriceList().uuid }, deps),
    ).rejects.toThrow(CustomerPriceListCompanyMismatchError);
    expect(deps.repository.updateCustomer).not.toHaveBeenCalled();
  });

  it("rejects a Customer outside the tenant", async () => {
    const deps = buildDeps();
    (deps.repository.findCustomerByUuid as jest.Mock).mockResolvedValue(null);

    await expect(
      assignCustomerPriceList({ tenantId: 2n, userUuid: ACTOR_USER_UUID, customerUuid: buildCustomer().uuid, priceListUuid: buildPriceList().uuid }, deps),
    ).rejects.toThrow(CustomerNotFoundError);
    expect(deps.repository.findCustomerByUuid).toHaveBeenCalledWith(2n, buildCustomer().uuid);
    expect(deps.repository.updateCustomer).not.toHaveBeenCalled();
  });

  it("rejects a Price List outside the tenant", async () => {
    const deps = buildDeps();
    (deps.repository.findPriceListByUuid as jest.Mock).mockResolvedValue(null);

    await expect(
      assignCustomerPriceList({ tenantId: 2n, userUuid: ACTOR_USER_UUID, customerUuid: buildCustomer().uuid, priceListUuid: buildPriceList().uuid }, deps),
    ).rejects.toThrow(PriceListNotFoundError);
    expect(deps.repository.findPriceListByUuid).toHaveBeenCalledWith(2n, buildPriceList().uuid);
    expect(deps.repository.updateCustomer).not.toHaveBeenCalled();
  });
});
