import { setPriceListLineEndDate } from "./set-price-list-line-end-date.service";
import {
  InvalidPriceListLineDateRangeError,
  PriceListLineBackdatedError,
  PriceListLineEndedError,
  PriceListLineOverlapError,
} from "../domain/errors/sales.errors";
import { ACTOR_USER_UUID, buildPriceList, buildPriceListLine, createPriceListLineDeps } from "./test-support/fixtures";

const day = (iso: string) => new Date(`${iso}T00:00:00.000Z`);
const effectiveLine = buildPriceListLine({ effectiveStartDate: day("2027-01-01") });

function depsWith(line = effectiveLine) {
  const deps = createPriceListLineDeps();
  (deps.repository.findPriceListLineByUuid as jest.Mock).mockResolvedValue(line);
  return deps;
}

const base = { tenantId: 1n, userUuid: ACTOR_USER_UUID, priceListUuid: buildPriceList().uuid, lineUuid: effectiveLine.uuid };

describe("setPriceListLineEndDate (PRC-007, Company date 2027-02-15)", () => {
  it("ends an effective line in the future", async () => {
    const deps = depsWith();
    await setPriceListLineEndDate({ ...base, effectiveEndDate: day("2027-03-31"), updatedBy: 7n }, deps);
    expect(deps.repository.updatePriceListLine).toHaveBeenCalledWith(1n, effectiveLine.uuid, {
      effectiveEndDate: day("2027-03-31"),
      updatedBy: 7n,
    });
  });

  it("allows ending an effective line today (inclusive end)", async () => {
    await expect(setPriceListLineEndDate({ ...base, effectiveEndDate: day("2027-02-15") }, depsWith())).resolves.toBeDefined();
  });

  it("rejects ending an effective line before today", async () => {
    const deps = depsWith();
    await expect(setPriceListLineEndDate({ ...base, effectiveEndDate: day("2027-02-14") }, deps)).rejects.toThrow(
      PriceListLineBackdatedError,
    );
    expect(deps.repository.updatePriceListLine).not.toHaveBeenCalled();
  });

  it("makes an effective line open-ended with a null end date", async () => {
    const deps = depsWith(buildPriceListLine({ effectiveEndDate: day("2027-03-31") }));
    await setPriceListLineEndDate({ ...base, effectiveEndDate: null }, deps);
    expect(deps.repository.updatePriceListLine).toHaveBeenCalledWith(1n, effectiveLine.uuid, { effectiveEndDate: null, updatedBy: null });
  });

  it("cannot reopen an ended line", async () => {
    const deps = depsWith(buildPriceListLine({ effectiveEndDate: day("2027-02-14") }));
    await expect(setPriceListLineEndDate({ ...base, effectiveEndDate: null }, deps)).rejects.toThrow(PriceListLineEndedError);
    await expect(setPriceListLineEndDate({ ...base, effectiveEndDate: day("2027-12-31") }, deps)).rejects.toThrow(
      PriceListLineEndedError,
    );
  });

  it("rejects an end date before a future line's start date", async () => {
    const deps = depsWith(buildPriceListLine({ effectiveStartDate: day("2027-03-10") }));
    await expect(setPriceListLineEndDate({ ...base, effectiveEndDate: day("2027-03-09") }, deps)).rejects.toThrow(
      InvalidPriceListLineDateRangeError,
    );
  });

  it("rejects extending a line into a later line of the same Product and minimum quantity", async () => {
    const deps = depsWith(buildPriceListLine({ effectiveEndDate: day("2027-03-31") }));
    (deps.repository.listPriceListLines as jest.Mock).mockResolvedValue([
      buildPriceListLine({ uuid: "00000000-0000-0000-0000-000000000401", effectiveStartDate: day("2027-05-01") }),
    ]);
    await expect(setPriceListLineEndDate({ ...base, effectiveEndDate: null }, deps)).rejects.toThrow(PriceListLineOverlapError);
    await expect(setPriceListLineEndDate({ ...base, effectiveEndDate: day("2027-04-30") }, deps)).resolves.toBeDefined();
  });
});
