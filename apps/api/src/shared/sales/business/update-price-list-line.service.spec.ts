import { updatePriceListLine } from "./update-price-list-line.service";
import {
  PriceListLineBackdatedError,
  PriceListLineEndedError,
  PriceListLineImmutableError,
  PriceListLineNotFoundError,
  PriceListLineOverlapError,
  ProductCompanyMismatchError,
} from "../domain/errors/sales.errors";
import { ACTOR_USER_UUID, buildPriceList, buildPriceListLine, createPriceListLineDeps } from "./test-support/fixtures";

const day = (iso: string) => new Date(`${iso}T00:00:00.000Z`);
const futureLine = buildPriceListLine({ effectiveStartDate: day("2027-03-01") });
const effectiveLine = buildPriceListLine({ effectiveStartDate: day("2027-01-01") });
const endedLine = buildPriceListLine({ effectiveStartDate: day("2027-01-01"), effectiveEndDate: day("2027-01-31") });

function depsWith(line = futureLine) {
  const deps = createPriceListLineDeps();
  (deps.repository.findPriceListLineByUuid as jest.Mock).mockResolvedValue(line);
  return deps;
}

const base = { tenantId: 1n, userUuid: ACTOR_USER_UUID, priceListUuid: buildPriceList().uuid, lineUuid: futureLine.uuid };

describe("updatePriceListLine (PRC-007, Company date 2027-02-15)", () => {
  it("edits a future-dated line's price", async () => {
    const deps = depsWith();

    await updatePriceListLine({ ...base, price: "0.09", updatedBy: 7n }, deps);

    expect(deps.repository.updatePriceListLine).toHaveBeenCalledWith(1n, futureLine.uuid, {
      productUuid: undefined,
      price: "0.09",
      minimumQuantity: undefined,
      effectiveStartDate: undefined,
      effectiveEndDate: undefined,
      updatedBy: 7n,
    });
  });

  it("moves a future-dated line's start, but not before today", async () => {
    const deps = depsWith();
    await expect(updatePriceListLine({ ...base, effectiveStartDate: day("2027-02-15") }, deps)).resolves.toBeDefined();
    await expect(updatePriceListLine({ ...base, effectiveStartDate: day("2027-02-14") }, deps)).rejects.toThrow(
      PriceListLineBackdatedError,
    );
  });

  it("rejects any edit of an effective line", async () => {
    const deps = depsWith(effectiveLine);
    await expect(updatePriceListLine({ ...base, price: "0.09" }, deps)).rejects.toThrow(PriceListLineImmutableError);
    expect(deps.repository.updatePriceListLine).not.toHaveBeenCalled();
  });

  it("rejects any edit of an ended line", async () => {
    const deps = depsWith(endedLine);
    await expect(updatePriceListLine({ ...base, effectiveEndDate: null }, deps)).rejects.toThrow(PriceListLineEndedError);
  });

  it("does not report the edited line as overlapping itself", async () => {
    const deps = depsWith();
    (deps.repository.listPriceListLines as jest.Mock).mockResolvedValue([futureLine]);
    await expect(updatePriceListLine({ ...base, price: "0.09" }, deps)).resolves.toBeDefined();
  });

  it("rejects an edit that overlaps another line of the same Product and minimum quantity", async () => {
    const deps = depsWith();
    (deps.repository.listPriceListLines as jest.Mock).mockResolvedValue([
      futureLine,
      buildPriceListLine({ uuid: "00000000-0000-0000-0000-000000000401", effectiveStartDate: day("2027-06-01") }),
    ]);
    await expect(updatePriceListLine({ ...base, effectiveEndDate: day("2027-06-30") }, deps)).rejects.toThrow(
      PriceListLineOverlapError,
    );
  });

  it("re-checks Product eligibility when the Product changes", async () => {
    const deps = depsWith();
    deps.inventoryProductPricing.getProductPricingFacts.mockResolvedValue({
      productUuid: "00000000-0000-0000-0000-000000000501",
      companyUuid: "00000000-0000-0000-0000-000000000101",
      hasBaseUnit: true,
    });
    await expect(
      updatePriceListLine({ ...base, productUuid: "00000000-0000-0000-0000-000000000501" }, deps),
    ).rejects.toThrow(ProductCompanyMismatchError);
  });

  it("reports a line that is not on the given Price List as not found", async () => {
    const deps = depsWith(buildPriceListLine({ priceListId: 99n, effectiveStartDate: day("2027-03-01") }));
    await expect(updatePriceListLine({ ...base, price: "0.09" }, deps)).rejects.toThrow(PriceListLineNotFoundError);
  });
});
