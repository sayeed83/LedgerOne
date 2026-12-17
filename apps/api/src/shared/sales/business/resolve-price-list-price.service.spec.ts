import { resolvePriceListPrice, ResolvePriceListPriceDeps } from "./resolve-price-list-price.service";
import {
  InvalidPriceResolutionQuantityError,
  PriceListLineOverlapError,
  PriceListNotFoundError,
} from "../domain/errors/sales.errors";
import {
  ACTOR_USER_UUID,
  createFakeAuthorizationPermissionCheckContract,
  buildPriceList, buildPriceListLine, createFakeSalesRepository } from "./test-support/fixtures";

const day = (iso: string) => new Date(`${iso}T00:00:00.000Z`);
const PRODUCT_UUID = "00000000-0000-0000-0000-000000000500";

const tier1 = buildPriceListLine({ uuid: "00000000-0000-0000-0000-000000000401", minimumQuantity: "1", price: "100" });
const tier10 = buildPriceListLine({ uuid: "00000000-0000-0000-0000-000000000410", minimumQuantity: "10", price: "90" });
const tier50 = buildPriceListLine({
  uuid: "00000000-0000-0000-0000-000000000450",
  minimumQuantity: "50",
  price: "80",
  effectiveEndDate: day("2027-03-31"),
});

function buildDeps(lines = [tier1, tier10, tier50]): ResolvePriceListPriceDeps {
  const repository = createFakeSalesRepository();
  (repository.findPriceListByUuid as jest.Mock).mockResolvedValue(buildPriceList());
  (repository.listPriceListLines as jest.Mock).mockResolvedValue(lines);
  return { repository, authorizationPermissionCheck: createFakeAuthorizationPermissionCheckContract() };
}

function resolve(quantity: string, date: string, deps = buildDeps()) {
  return resolvePriceListPrice(
    { tenantId: 1n, userUuid: ACTOR_USER_UUID, priceListUuid: buildPriceList().uuid, productUuid: PRODUCT_UUID, quantity, transactionDate: day(date) },
    deps,
  );
}

describe("resolvePriceListPrice (PRC-002 / PRC-003)", () => {
  it.each([
    ["1", "100"],
    ["10", "90"],
    ["25", "90"],
    ["50", "80"],
    ["60", "80"],
  ])("quantity %s resolves to %s (largest minimum quantity not exceeding it)", async (quantity, price) => {
    expect((await resolve(quantity, "2027-02-15"))?.price).toBe(price);
  });

  it("returns null for a quantity below the lowest tier — no default price", async () => {
    await expect(resolve("0.5", "2027-02-15")).resolves.toBeNull();
  });

  it("treats the end date as inclusive and drops an ended tier the day after", async () => {
    expect((await resolve("60", "2027-03-31"))?.price).toBe("80");
    expect((await resolve("60", "2027-04-01"))?.price).toBe("90");
  });

  it("treats the start date as inclusive", async () => {
    expect((await resolve("1", "2027-01-01"))?.price).toBe("100");
    await expect(resolve("1", "2026-12-31")).resolves.toBeNull();
  });

  it("returns null in a gap between lines", async () => {
    const deps = buildDeps([
      buildPriceListLine({ effectiveEndDate: day("2027-01-31") }),
      buildPriceListLine({ uuid: "00000000-0000-0000-0000-000000000402", effectiveStartDate: day("2027-03-01") }),
    ]);
    await expect(resolve("5", "2027-02-15", deps)).resolves.toBeNull();
  });

  it("returns null when the Product has no lines on the Price List", async () => {
    await expect(resolve("5", "2027-02-15", buildDeps([]))).resolves.toBeNull();
  });

  it("only looks at this Price List's lines for this Product", async () => {
    const deps = buildDeps();
    await resolve("5", "2027-02-15", deps);
    expect(deps.repository.listPriceListLines).toHaveBeenCalledWith(1n, 10n, PRODUCT_UUID);
  });

  it("rejects a Price List outside the tenant", async () => {
    const deps = buildDeps();
    (deps.repository.findPriceListByUuid as jest.Mock).mockResolvedValue(null);
    await expect(resolve("5", "2027-02-15", deps)).rejects.toThrow(PriceListNotFoundError);
  });

  it.each(["-1", "abc"])("rejects quantity %p", async (quantity) => {
    await expect(resolve(quantity, "2027-02-15")).rejects.toThrow(InvalidPriceResolutionQuantityError);
  });

  it("fails loudly if stored lines violate PRC-001 rather than picking one", async () => {
    const deps = buildDeps([tier10, buildPriceListLine({ uuid: "00000000-0000-0000-0000-000000000411", minimumQuantity: "10.000000" })]);
    await expect(resolve("25", "2027-02-15", deps)).rejects.toThrow(PriceListLineOverlapError);
  });
});
