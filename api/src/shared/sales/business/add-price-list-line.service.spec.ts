import { addPriceListLine, AddPriceListLineInput } from "./add-price-list-line.service";
import {
  InvalidPriceListLineDateRangeError,
  InvalidPriceListLineMinimumQuantityError,
  InvalidPriceListLinePriceError,
  PriceListLineBackdatedError,
  PriceListLineOverlapError,
  PriceListNotFoundError,
  ProductCompanyMismatchError,
  ProductNotFoundError,
  ProductWithoutBaseUnitError,
} from "../domain/errors/sales.errors";
import { ACTOR_USER_UUID, buildPriceList, buildPriceListLine, createPriceListLineDeps } from "./test-support/fixtures";

const PRODUCT_UUID = "00000000-0000-0000-0000-000000000500";
const OTHER_COMPANY_UUID = "00000000-0000-0000-0000-000000000101";
const day = (iso: string) => new Date(`${iso}T00:00:00.000Z`);

function input(overrides: Partial<AddPriceListLineInput> = {}): AddPriceListLineInput {
  return {
    tenantId: 1n,
    userUuid: ACTOR_USER_UUID,
    priceListUuid: buildPriceList().uuid,
    productUuid: PRODUCT_UUID,
    price: "0.08",
    minimumQuantity: "1",
    effectiveStartDate: day("2027-03-01"),
    ...overrides,
  };
}

describe("addPriceListLine", () => {
  it("adds a valid, open-ended line at UTC midnight of its calendar dates", async () => {
    const deps = createPriceListLineDeps();

    await addPriceListLine(input({ effectiveStartDate: new Date("2027-03-01T15:30:00.000Z"), createdBy: 7n }), deps);

    expect(deps.repository.addPriceListLine).toHaveBeenCalledWith(1n, 10n, {
      productUuid: PRODUCT_UUID,
      price: "0.08",
      minimumQuantity: "1",
      effectiveStartDate: day("2027-03-01"),
      effectiveEndDate: null,
      createdBy: 7n,
    });
  });

  it("rejects a Price List outside the tenant", async () => {
    const deps = createPriceListLineDeps();
    (deps.repository.findPriceListByUuid as jest.Mock).mockResolvedValue(null);

    await expect(addPriceListLine(input({ tenantId: 2n }), deps)).rejects.toThrow(PriceListNotFoundError);
    expect(deps.repository.addPriceListLine).not.toHaveBeenCalled();
  });

  describe("Ch.46.8 values", () => {
    it.each(["-0.01", "abc", ""])("rejects price %p", async (price) => {
      await expect(addPriceListLine(input({ price }), createPriceListLineDeps())).rejects.toThrow(InvalidPriceListLinePriceError);
    });

    it("accepts a zero price (non-negative)", async () => {
      await expect(addPriceListLine(input({ price: "0" }), createPriceListLineDeps())).resolves.toBeDefined();
    });

    it.each(["0", "0.5", "-1", "x"])("rejects minimum quantity %p", async (minimumQuantity) => {
      await expect(addPriceListLine(input({ minimumQuantity }), createPriceListLineDeps())).rejects.toThrow(
        InvalidPriceListLineMinimumQuantityError,
      );
    });

    it("rejects an end date before the start date", async () => {
      await expect(
        addPriceListLine(input({ effectiveStartDate: day("2027-03-10"), effectiveEndDate: day("2027-03-09") }), createPriceListLineDeps()),
      ).rejects.toThrow(InvalidPriceListLineDateRangeError);
    });

    it("accepts a one-day line (inclusive start and end on the same date)", async () => {
      await expect(
        addPriceListLine(input({ effectiveStartDate: day("2027-03-10"), effectiveEndDate: day("2027-03-10") }), createPriceListLineDeps()),
      ).resolves.toBeDefined();
    });
  });

  describe("PRC-003 / PRC-004 Product eligibility", () => {
    it("checks the Product through the Inventory contract in the caller's tenant", async () => {
      const deps = createPriceListLineDeps();
      await addPriceListLine(input(), deps);
      expect(deps.inventoryProductPricing.getProductPricingFacts).toHaveBeenCalledWith(1n, PRODUCT_UUID);
    });

    it("rejects a Product that does not exist for the tenant (missing or cross-tenant)", async () => {
      const deps = createPriceListLineDeps();
      deps.inventoryProductPricing.getProductPricingFacts.mockResolvedValue(null);
      await expect(addPriceListLine(input(), deps)).rejects.toThrow(ProductNotFoundError);
    });

    it("rejects a Product of another Company", async () => {
      const deps = createPriceListLineDeps();
      deps.inventoryProductPricing.getProductPricingFacts.mockResolvedValue({
        productUuid: PRODUCT_UUID,
        companyUuid: OTHER_COMPANY_UUID,
        hasBaseUnit: true,
      });
      await expect(addPriceListLine(input(), deps)).rejects.toThrow(ProductCompanyMismatchError);
    });

    it("rejects a Product without a base Unit", async () => {
      const deps = createPriceListLineDeps();
      deps.inventoryProductPricing.getProductPricingFacts.mockResolvedValue({
        productUuid: PRODUCT_UUID,
        companyUuid: buildPriceList().companyUuid,
        hasBaseUnit: false,
      });
      await expect(addPriceListLine(input(), deps)).rejects.toThrow(ProductWithoutBaseUnitError);
    });
  });

  describe("PRC-007 no backdating (Company date 2027-02-15)", () => {
    it("allows a line starting today (inclusive)", async () => {
      await expect(addPriceListLine(input({ effectiveStartDate: day("2027-02-15") }), createPriceListLineDeps())).resolves.toBeDefined();
    });

    it("rejects a line starting before today", async () => {
      const deps = createPriceListLineDeps();
      await expect(addPriceListLine(input({ effectiveStartDate: day("2027-02-14") }), deps)).rejects.toThrow(PriceListLineBackdatedError);
      expect(deps.repository.addPriceListLine).not.toHaveBeenCalled();
    });

    it("uses the Company's date, not UTC: 2027-02-15T20:00Z is already 2027-02-16 in Asia/Kolkata", async () => {
      const deps = createPriceListLineDeps({ now: new Date("2027-02-15T20:00:00.000Z"), timeZone: "Asia/Kolkata" });
      await expect(addPriceListLine(input({ effectiveStartDate: day("2027-02-15") }), deps)).rejects.toThrow(PriceListLineBackdatedError);
    });

    it("uses the Company's date, not UTC: 2027-02-16T03:00Z is still 2027-02-15 in America/New_York", async () => {
      const deps = createPriceListLineDeps({ now: new Date("2027-02-16T03:00:00.000Z"), timeZone: "America/New_York" });
      await expect(addPriceListLine(input({ effectiveStartDate: day("2027-02-15") }), deps)).resolves.toBeDefined();
    });
  });

  describe("PRC-001 no overlap", () => {
    const existing = buildPriceListLine({
      minimumQuantity: "1.000000",
      effectiveStartDate: day("2027-03-01"),
      effectiveEndDate: day("2027-03-31"),
    });

    it("lists only this Price List's lines for this Product", async () => {
      const deps = createPriceListLineDeps();
      await addPriceListLine(input(), deps);
      expect(deps.repository.listPriceListLines).toHaveBeenCalledWith(1n, 10n, PRODUCT_UUID);
    });

    it("rejects an overlapping line with the same minimum quantity (decimal-equal)", async () => {
      const deps = createPriceListLineDeps();
      (deps.repository.listPriceListLines as jest.Mock).mockResolvedValue([existing]);
      await expect(addPriceListLine(input({ effectiveStartDate: day("2027-03-15") }), deps)).rejects.toThrow(PriceListLineOverlapError);
    });

    it("treats the existing end date as inclusive (starting on it overlaps)", async () => {
      const deps = createPriceListLineDeps();
      (deps.repository.listPriceListLines as jest.Mock).mockResolvedValue([existing]);
      await expect(addPriceListLine(input({ effectiveStartDate: day("2027-03-31") }), deps)).rejects.toThrow(PriceListLineOverlapError);
    });

    it("allows the adjacent day after the existing end date", async () => {
      const deps = createPriceListLineDeps();
      (deps.repository.listPriceListLines as jest.Mock).mockResolvedValue([existing]);
      await expect(addPriceListLine(input({ effectiveStartDate: day("2027-04-01") }), deps)).resolves.toBeDefined();
    });

    it("allows a gap between ranges", async () => {
      const deps = createPriceListLineDeps();
      (deps.repository.listPriceListLines as jest.Mock).mockResolvedValue([existing]);
      await expect(addPriceListLine(input({ effectiveStartDate: day("2027-05-01") }), deps)).resolves.toBeDefined();
    });

    it("allows the same dates at a different minimum quantity (a quantity tier)", async () => {
      const deps = createPriceListLineDeps();
      (deps.repository.listPriceListLines as jest.Mock).mockResolvedValue([existing]);
      await expect(
        addPriceListLine(input({ minimumQuantity: "1000", effectiveStartDate: day("2027-03-01") }), deps),
      ).resolves.toBeDefined();
    });

    it("allows the same dates for a different Product or Price List (no lines listed for that pair)", async () => {
      const deps = createPriceListLineDeps();
      (deps.repository.listPriceListLines as jest.Mock).mockResolvedValue([]);
      await expect(
        addPriceListLine(input({ productUuid: "00000000-0000-0000-0000-000000000501", effectiveStartDate: day("2027-03-01") }), deps),
      ).resolves.toBeDefined();
    });
  });
});
