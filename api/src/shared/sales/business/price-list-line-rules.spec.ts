import {
  compareDecimalStrings,
  dateRangesOverlap,
  findOverlappingLine,
  isNonNegativeDecimalString,
  previousCalendarDate,
  priceListLineState,
} from "./price-list-line-rules";
import { buildPriceListLine } from "./test-support/fixtures";

describe("price-list-line-rules", () => {
  describe("decimal strings", () => {
    it("accepts only unsigned, well-formed decimals", () => {
      expect(isNonNegativeDecimalString("0")).toBe(true);
      expect(isNonNegativeDecimalString("1000.000000")).toBe(true);
      expect(isNonNegativeDecimalString("-1")).toBe(false);
      expect(isNonNegativeDecimalString("1e3")).toBe(false);
      expect(isNonNegativeDecimalString("")).toBe(false);
    });

    it("compares exactly regardless of scale", () => {
      expect(compareDecimalStrings("1000", "1000.000000")).toBe(0);
      expect(compareDecimalStrings("0.999999", "1")).toBe(-1);
      expect(compareDecimalStrings("50", "10.5")).toBe(1);
    });
  });

  describe("calendar dates", () => {
    it("steps back across month, year, and leap-day boundaries", () => {
      expect(previousCalendarDate("2027-03-01")).toBe("2027-02-28");
      expect(previousCalendarDate("2028-03-01")).toBe("2028-02-29");
      expect(previousCalendarDate("2027-01-01")).toBe("2026-12-31");
    });

    it("treats both ends as inclusive and a null end as open-ended", () => {
      expect(dateRangesOverlap("2027-01-01", "2027-03-31", "2027-03-31", null)).toBe(true);
      expect(dateRangesOverlap("2027-01-01", "2027-03-31", "2027-04-01", null)).toBe(false);
      expect(dateRangesOverlap("2027-05-01", null, "2027-01-01", null)).toBe(true);
      expect(dateRangesOverlap("2027-01-01", "2027-01-31", "2027-03-01", "2027-03-31")).toBe(false);
    });
  });

  describe("priceListLineState", () => {
    const today = "2027-02-15";

    it("classifies by the inclusive range against the Company's current date", () => {
      expect(priceListLineState(buildPriceListLine({ effectiveStartDate: new Date("2027-02-16T00:00:00.000Z") }), today)).toBe("future");
      expect(priceListLineState(buildPriceListLine({ effectiveStartDate: new Date("2027-02-15T00:00:00.000Z") }), today)).toBe("effective");
      expect(priceListLineState(buildPriceListLine({ effectiveEndDate: new Date("2027-02-15T00:00:00.000Z") }), today)).toBe("effective");
      expect(priceListLineState(buildPriceListLine({ effectiveEndDate: new Date("2027-02-14T00:00:00.000Z") }), today)).toBe("ended");
    });
  });

  describe("findOverlappingLine", () => {
    it("matches only the same minimum quantity with an overlapping range, ignoring the excluded line", () => {
      const existing = buildPriceListLine({ minimumQuantity: "1.000000" });
      const slot = { minimumQuantity: "1", effectiveStartDate: "2027-06-01", effectiveEndDate: null };

      expect(findOverlappingLine([existing], slot)?.uuid).toBe(existing.uuid);
      expect(findOverlappingLine([existing], { ...slot, minimumQuantity: "1000" })).toBeUndefined();
      expect(findOverlappingLine([existing], slot, existing.uuid)).toBeUndefined();
    });
  });
});
