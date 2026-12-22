import { replacePriceListLinePrice } from "./replace-price-list-line-price.service";
import {
  InvalidPriceListLineDateRangeError,
  InvalidPriceListLinePriceError,
  PriceListLineBackdatedError,
  PriceListLineEndedError,
  PriceListLineNotEffectiveError,
  PriceListLineOverlapError,
} from "../domain/errors/sales.errors";
import { ACTOR_USER_UUID, buildPriceList, buildPriceListLine, createPriceListLineDeps } from "./test-support/fixtures";

const day = (iso: string) => new Date(`${iso}T00:00:00.000Z`);
const effectiveLine = buildPriceListLine({ minimumQuantity: "1000", price: "0.06", effectiveStartDate: day("2027-01-01") });

function depsWith(line = effectiveLine) {
  const deps = createPriceListLineDeps();
  (deps.repository.findPriceListLineByUuid as jest.Mock).mockResolvedValue(line);
  return deps;
}

const base = { tenantId: 1n, userUuid: ACTOR_USER_UUID, priceListUuid: buildPriceList().uuid, lineUuid: effectiveLine.uuid, price: "0.07" };

describe("replacePriceListLinePrice (§46.5, PRC-007, Company date 2027-02-15)", () => {
  it("ends the existing line the day before and adds the replacement, both in one transaction", async () => {
    const deps = depsWith();

    const result = await replacePriceListLinePrice({ ...base, effectiveStartDate: day("2027-04-01"), updatedBy: 7n }, deps);

    expect(deps.transactionRunner.run).toHaveBeenCalledTimes(1);
    expect(deps.repository.updatePriceListLine).toHaveBeenCalledWith(
      1n,
      effectiveLine.uuid,
      { effectiveEndDate: day("2027-03-31"), updatedBy: 7n },
      "fake-tx",
    );
    expect(deps.repository.addPriceListLine).toHaveBeenCalledWith(
      1n,
      10n,
      {
        productUuid: effectiveLine.productUuid,
        price: "0.07",
        minimumQuantity: "1000",
        effectiveStartDate: day("2027-04-01"),
        effectiveEndDate: null,
        createdBy: 7n,
      },
      "fake-tx",
    );
    expect(result.endedLine.effectiveEndDate).toEqual(day("2027-03-31"));
    expect(result.replacementLine.price).toBe("0.07");
  });

  it("allows the replacement to start tomorrow (the existing line then ends today)", async () => {
    await expect(replacePriceListLinePrice({ ...base, effectiveStartDate: day("2027-02-16") }, depsWith())).resolves.toBeDefined();
  });

  it("rejects a replacement starting today or earlier (the existing line would end before today)", async () => {
    const deps = depsWith();
    await expect(replacePriceListLinePrice({ ...base, effectiveStartDate: day("2027-02-15") }, deps)).rejects.toThrow(
      PriceListLineBackdatedError,
    );
    expect(deps.transactionRunner.run).not.toHaveBeenCalled();
  });

  it("rejects replacing a future-dated line (it is edited in place instead)", async () => {
    const deps = depsWith(buildPriceListLine({ effectiveStartDate: day("2027-03-01") }));
    await expect(replacePriceListLinePrice({ ...base, effectiveStartDate: day("2027-04-01") }, deps)).rejects.toThrow(
      PriceListLineNotEffectiveError,
    );
  });

  it("rejects replacing an ended line", async () => {
    const deps = depsWith(buildPriceListLine({ effectiveEndDate: day("2027-02-14") }));
    await expect(replacePriceListLinePrice({ ...base, effectiveStartDate: day("2027-04-01") }, deps)).rejects.toThrow(
      PriceListLineEndedError,
    );
  });

  it("rejects a replacement that would lengthen the existing line", async () => {
    const deps = depsWith(buildPriceListLine({ minimumQuantity: "1000", effectiveEndDate: day("2027-03-31") }));
    await expect(replacePriceListLinePrice({ ...base, effectiveStartDate: day("2027-04-02") }, deps)).rejects.toThrow(
      InvalidPriceListLineDateRangeError,
    );
  });

  it("validates the replacement price", async () => {
    await expect(
      replacePriceListLinePrice({ ...base, price: "-1", effectiveStartDate: day("2027-04-01") }, depsWith()),
    ).rejects.toThrow(InvalidPriceListLinePriceError);
  });

  it("rejects a replacement overlapping another line of the same Product and minimum quantity, before any write", async () => {
    const deps = depsWith();
    (deps.repository.listPriceListLines as jest.Mock).mockResolvedValue([
      effectiveLine,
      buildPriceListLine({ uuid: "00000000-0000-0000-0000-000000000401", minimumQuantity: "1000", effectiveStartDate: day("2027-06-01") }),
    ]);
    await expect(replacePriceListLinePrice({ ...base, effectiveStartDate: day("2027-04-01") }, deps)).rejects.toThrow(
      PriceListLineOverlapError,
    );
    expect(deps.transactionRunner.run).not.toHaveBeenCalled();
  });

  it("propagates a failure of the second write out of the transaction", async () => {
    const deps = depsWith();
    const failure = new Error("insert failed");
    (deps.repository.addPriceListLine as jest.Mock).mockRejectedValue(failure);

    await expect(replacePriceListLinePrice({ ...base, effectiveStartDate: day("2027-04-01") }, deps)).rejects.toBe(failure);
    expect(deps.repository.updatePriceListLine).toHaveBeenCalledWith(1n, effectiveLine.uuid, expect.anything(), "fake-tx");
  });
});
