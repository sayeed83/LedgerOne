import { getProductPricingFacts, GetProductPricingFactsDeps } from "./get-product-pricing-facts.service";
import { buildProduct, createFakeInventoryRepository } from "./test-support/fixtures";

function buildDeps(): GetProductPricingFactsDeps {
  return { repository: createFakeInventoryRepository() };
}

describe("getProductPricingFacts", () => {
  it("returns only the published facts for an existing Product with a Unit", async () => {
    const deps = buildDeps();
    const product = buildProduct({ unitId: 5n, companyUuid: "00000000-0000-0000-0000-000000000100" });
    (deps.repository.findProductByUuid as jest.Mock).mockResolvedValue(product);

    const result = await getProductPricingFacts({ tenantId: 1n, productUuid: product.uuid }, deps);

    expect(result).toEqual({
      productUuid: product.uuid,
      companyUuid: "00000000-0000-0000-0000-000000000100",
      hasBaseUnit: true,
    });
  });

  it("reports hasBaseUnit false when the Product has no Unit (e.g. a Non-Stocked Product)", async () => {
    const deps = buildDeps();
    (deps.repository.findProductByUuid as jest.Mock).mockResolvedValue(buildProduct({ unitId: null, isStocked: false }));

    const result = await getProductPricingFacts({ tenantId: 1n, productUuid: "00000000-0000-0000-0000-000000000003" }, deps);

    expect(result?.hasBaseUnit).toBe(false);
  });

  it("queries scoped to the caller's tenant and returns null when that tenant has no such Product", async () => {
    const deps = buildDeps();
    (deps.repository.findProductByUuid as jest.Mock).mockResolvedValue(null);

    const result = await getProductPricingFacts({ tenantId: 2n, productUuid: "00000000-0000-0000-0000-000000000003" }, deps);

    expect(deps.repository.findProductByUuid).toHaveBeenCalledWith(2n, "00000000-0000-0000-0000-000000000003");
    expect(result).toBeNull();
  });

  it("returns null for a nonexistent Product", async () => {
    const deps = buildDeps();
    (deps.repository.findProductByUuid as jest.Mock).mockResolvedValue(null);

    await expect(
      getProductPricingFacts({ tenantId: 1n, productUuid: "00000000-0000-0000-0000-000000000999" }, deps),
    ).resolves.toBeNull();
  });

  it("propagates repository errors unchanged", async () => {
    const deps = buildDeps();
    const failure = new Error("connection lost");
    (deps.repository.findProductByUuid as jest.Mock).mockRejectedValue(failure);

    await expect(
      getProductPricingFacts({ tenantId: 1n, productUuid: "00000000-0000-0000-0000-000000000003" }, deps),
    ).rejects.toBe(failure);
  });
});
