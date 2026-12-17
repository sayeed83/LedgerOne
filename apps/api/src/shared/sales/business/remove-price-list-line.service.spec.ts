import { removePriceListLine } from "./remove-price-list-line.service";
import {
  PriceListLineEndedError,
  PriceListLineImmutableError,
  PriceListLineNotFoundError,
} from "../domain/errors/sales.errors";
import { ACTOR_USER_UUID, buildPriceList, buildPriceListLine, createPriceListLineDeps } from "./test-support/fixtures";

const day = (iso: string) => new Date(`${iso}T00:00:00.000Z`);

function depsWith(line: ReturnType<typeof buildPriceListLine> | null) {
  const deps = createPriceListLineDeps();
  (deps.repository.findPriceListLineByUuid as jest.Mock).mockResolvedValue(line);
  return deps;
}

const base = { tenantId: 1n, userUuid: ACTOR_USER_UUID, priceListUuid: buildPriceList().uuid, lineUuid: buildPriceListLine().uuid };

describe("removePriceListLine (PRC-007, Company date 2027-02-15)", () => {
  it("soft-deletes a future-dated line", async () => {
    const deps = depsWith(buildPriceListLine({ effectiveStartDate: day("2027-02-16") }));
    await removePriceListLine(base, deps);
    expect(deps.repository.removePriceListLine).toHaveBeenCalledWith(1n, base.lineUuid);
  });

  it("never deletes an effective line (a line starting today is effective)", async () => {
    const deps = depsWith(buildPriceListLine({ effectiveStartDate: day("2027-02-15") }));
    await expect(removePriceListLine(base, deps)).rejects.toThrow(PriceListLineImmutableError);
    expect(deps.repository.removePriceListLine).not.toHaveBeenCalled();
  });

  it("never deletes an ended line", async () => {
    const deps = depsWith(buildPriceListLine({ effectiveEndDate: day("2027-02-14") }));
    await expect(removePriceListLine(base, deps)).rejects.toThrow(PriceListLineEndedError);
  });

  it("rejects a line outside the tenant", async () => {
    const deps = depsWith(null);
    await expect(removePriceListLine({ ...base, tenantId: 2n }, deps)).rejects.toThrow(PriceListLineNotFoundError);
    expect(deps.repository.findPriceListLineByUuid).toHaveBeenCalledWith(2n, base.lineUuid);
  });
});
