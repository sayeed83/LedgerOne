// Authoritative Business-layer authorization for every Price List use case
// (09_SECURITY_GUIDELINES.md AUTHZ-003, ADR-008 §5): each is checked against
// exactly its permission key from permission-matrix.md, through a test double
// of Authorization's published permission-check contract — permission keys,
// never roles.
import { createPriceList } from "./create-price-list.service";
import { updatePriceList } from "./update-price-list.service";
import { assignCustomerPriceList } from "./assign-customer-price-list.service";
import { addPriceListLine } from "./add-price-list-line.service";
import { updatePriceListLine } from "./update-price-list-line.service";
import { removePriceListLine } from "./remove-price-list-line.service";
import { setPriceListLineEndDate } from "./set-price-list-line-end-date.service";
import { replacePriceListLinePrice } from "./replace-price-list-line-price.service";
import { resolvePriceListPrice } from "./resolve-price-list-price.service";
import { PRICE_LIST_PERMISSIONS, PriceListPermissionKey } from "./price-list-authorization";
import { PermissionDeniedError } from "../domain/errors/sales.errors";
import { salesManifest } from "../module.manifest";
import {
  ACTOR_USER_UUID,
  buildCustomer,
  buildPriceList,
  buildPriceListLine,
  createFakeAuthorizationPermissionCheckContract,
  createPriceListLineDeps,
} from "./test-support/fixtures";

type Deps = ReturnType<typeof createPriceListLineDeps>;

const day = (iso: string) => new Date(`${iso}T00:00:00.000Z`);
const TENANT_ID = 1n;
const PRICE_LIST_UUID = buildPriceList().uuid;
const futureLine = buildPriceListLine({ effectiveStartDate: day("2027-03-01") });
const effectiveLine = buildPriceListLine({ effectiveStartDate: day("2027-01-01") });
const ALL_KEYS = Object.values(PRICE_LIST_PERMISSIONS) as PriceListPermissionKey[];

interface UseCase {
  name: string;
  key: PriceListPermissionKey;
  arrange: (deps: Deps) => void;
  act: (deps: Deps) => Promise<unknown>;
}

const base = { tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID };

const USE_CASES: UseCase[] = [
  {
    name: "createPriceList",
    key: "sales.price_list.create",
    arrange: (deps) => {
      (deps.repository.findPriceListByName as jest.Mock).mockResolvedValue(null);
      (deps.repository.createPriceList as jest.Mock).mockResolvedValue(buildPriceList());
    },
    act: (deps) =>
      createPriceList({ ...base, companyUuid: buildPriceList().companyUuid, name: "Wholesale", currencyUuid: buildPriceList().currencyUuid }, deps),
  },
  {
    name: "updatePriceList",
    key: "sales.price_list.edit",
    arrange: (deps) => {
      (deps.repository.findPriceListByName as jest.Mock).mockResolvedValue(null);
      (deps.repository.updatePriceList as jest.Mock).mockResolvedValue(buildPriceList({ name: "Retail" }));
    },
    act: (deps) => updatePriceList({ ...base, priceListUuid: PRICE_LIST_UUID, name: "Retail" }, deps),
  },
  {
    name: "assignCustomerPriceList",
    key: "sales.customer.assign_price_list",
    arrange: (deps) => {
      (deps.repository.findCustomerByUuid as jest.Mock).mockResolvedValue(buildCustomer());
      (deps.repository.updateCustomer as jest.Mock).mockResolvedValue(buildCustomer({ priceListId: 10n }));
    },
    act: (deps) => assignCustomerPriceList({ ...base, customerUuid: buildCustomer().uuid, priceListUuid: PRICE_LIST_UUID }, deps),
  },
  {
    name: "addPriceListLine",
    key: "sales.price_list_line.create",
    arrange: () => undefined,
    act: (deps) =>
      addPriceListLine(
        { ...base, priceListUuid: PRICE_LIST_UUID, productUuid: futureLine.productUuid, price: "0.08", minimumQuantity: "1", effectiveStartDate: day("2027-03-01") },
        deps,
      ),
  },
  {
    name: "updatePriceListLine",
    key: "sales.price_list_line.edit",
    arrange: (deps) => (deps.repository.findPriceListLineByUuid as jest.Mock).mockResolvedValue(futureLine),
    act: (deps) => updatePriceListLine({ ...base, priceListUuid: PRICE_LIST_UUID, lineUuid: futureLine.uuid, price: "0.09" }, deps),
  },
  {
    name: "removePriceListLine",
    key: "sales.price_list_line.delete",
    arrange: (deps) => (deps.repository.findPriceListLineByUuid as jest.Mock).mockResolvedValue(futureLine),
    act: (deps) => removePriceListLine({ ...base, priceListUuid: PRICE_LIST_UUID, lineUuid: futureLine.uuid }, deps),
  },
  {
    name: "setPriceListLineEndDate",
    key: "sales.price_list_line.edit",
    arrange: (deps) => (deps.repository.findPriceListLineByUuid as jest.Mock).mockResolvedValue(effectiveLine),
    act: (deps) =>
      setPriceListLineEndDate({ ...base, priceListUuid: PRICE_LIST_UUID, lineUuid: effectiveLine.uuid, effectiveEndDate: day("2027-03-31") }, deps),
  },
  {
    name: "replacePriceListLinePrice",
    key: "sales.price_list_line.replace",
    arrange: (deps) => (deps.repository.findPriceListLineByUuid as jest.Mock).mockResolvedValue(effectiveLine),
    act: (deps) =>
      replacePriceListLinePrice(
        { ...base, priceListUuid: PRICE_LIST_UUID, lineUuid: effectiveLine.uuid, price: "0.07", effectiveStartDate: day("2027-04-01") },
        deps,
      ),
  },
  {
    name: "resolvePriceListPrice",
    key: "sales.price_list.view",
    arrange: (deps) => (deps.repository.listPriceListLines as jest.Mock).mockResolvedValue([buildPriceListLine()]),
    act: (deps) =>
      resolvePriceListPrice(
        { ...base, priceListUuid: PRICE_LIST_UUID, productUuid: futureLine.productUuid, quantity: "5", transactionDate: day("2027-02-15") },
        deps,
      ),
  },
];

/** Deps whose permission-check double grants exactly `grantedKeys`. */
function depsGranting(grantedKeys: readonly string[]): Deps {
  const deps = createPriceListLineDeps();
  deps.authorizationPermissionCheck = createFakeAuthorizationPermissionCheckContract(grantedKeys);
  return deps;
}

/** No repository, cross-module contract, or transaction was touched — the check ran first. */
function expectNothingTouched(deps: Deps) {
  for (const method of Object.values(deps.repository)) {
    expect(method).not.toHaveBeenCalled();
  }
  expect(deps.inventoryProductPricing.getProductPricingFacts).not.toHaveBeenCalled();
  expect(deps.organizationCompanyTimeZone.getCompanyTimeZone).not.toHaveBeenCalled();
  expect(deps.transactionRunner.run).not.toHaveBeenCalled();
}

describe("Price List Business-layer authorization (AUTHZ-003, ADR-008)", () => {
  it("uses exactly the eight Price List keys the Sales manifest declares (permission-matrix.md)", () => {
    const manifestPriceListKeys = salesManifest.permissions
      .map((p) => p.permissionKey)
      .filter(
        (key) =>
          !key.startsWith("sales.quotation.") &&
          !key.startsWith("sales.sales_order.") &&
          !key.startsWith("sales.delivery.") &&
          !key.startsWith("sales.invoice.") &&
          !key.startsWith("sales.credit_note.") &&
          !key.startsWith("sales.sales_return.") &&
          !key.startsWith("sales.collection."),
      );
    expect([...ALL_KEYS].sort()).toEqual(manifestPriceListKeys.sort());
  });

  describe.each(USE_CASES)("$name requires $key", ({ key, arrange, act }) => {
    it("succeeds when the caller holds exactly that permission, checked with the server-derived identity", async () => {
      const deps = depsGranting([key]);
      arrange(deps);

      await expect(act(deps)).resolves.not.toThrow();
      expect(deps.authorizationPermissionCheck.hasPermission).toHaveBeenCalledTimes(1);
      expect(deps.authorizationPermissionCheck.hasPermission).toHaveBeenCalledWith({
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        permissionKey: key,
      });
    });

    it("is denied — before any lookup or write — when the caller holds every other Price List permission but not that one", async () => {
      const deps = depsGranting(ALL_KEYS.filter((k) => k !== key));
      arrange(deps);

      await expect(act(deps)).rejects.toThrow(new PermissionDeniedError(ACTOR_USER_UUID, key));
      expectNothingTouched(deps);
    });

    it("re-checks on every call (no cached decision)", async () => {
      const deps = depsGranting([key]);
      arrange(deps);

      await act(deps);
      await act(deps);

      expect(deps.authorizationPermissionCheck.hasPermission).toHaveBeenCalledTimes(2);
    });
  });

  describe("one permission never implies another", () => {
    const useCase = (name: string): UseCase => {
      const found = USE_CASES.find((u) => u.name === name);
      if (!found) throw new Error(`No use case ${name}`);
      return found;
    };

    it.each([
      ["sales.price_list.view", "createPriceList"],
      ["sales.price_list.create", "updatePriceList"],
      ["sales.price_list.edit", "assignCustomerPriceList"],
      ["sales.price_list_line.edit", "removePriceListLine"],
      ["sales.price_list_line.edit", "replacePriceListLinePrice"],
      ["sales.price_list_line.replace", "updatePriceListLine"],
      ["sales.price_list_line.replace", "setPriceListLineEndDate"],
      ["sales.customer.assign_price_list", "updatePriceList"],
      ["sales.price_list.edit", "addPriceListLine"],
      ["sales.price_list_line.create", "resolvePriceListPrice"],
    ])("%s does not permit %s", async (grantedKey, name) => {
      const { arrange, act } = useCase(name);
      const deps = depsGranting([grantedKey]);
      arrange(deps);

      await expect(act(deps)).rejects.toThrow(PermissionDeniedError);
      expectNothingTouched(deps);
    });
  });

  it("propagates an Authorization/infrastructure failure instead of treating it as a denial", async () => {
    const deps = createPriceListLineDeps();
    const failure = new Error("authorization store unavailable");
    deps.authorizationPermissionCheck.hasPermission.mockRejectedValue(failure);

    await expect(updatePriceList({ ...base, priceListUuid: PRICE_LIST_UUID, name: "Retail" }, deps)).rejects.toBe(failure);
    expect(deps.repository.findPriceListByUuid).not.toHaveBeenCalled();
  });

  it("names only the caller and the permission key in the denial, never role information", () => {
    const error = new PermissionDeniedError(ACTOR_USER_UUID, "sales.price_list.view");
    expect(error.message).toBe(`User '${ACTOR_USER_UUID}' does not have permission 'sales.price_list.view'.`);
  });
});
