// Shared Price List Line rule helpers for this module's Price List use cases
// (00_BUSINESS_RULES.md Ch.46) — small, framework-agnostic functions with no
// I/O, mirroring Accounting's own `ledger-cursor.ts` helper placement. Not a
// `.service.ts` file, so it carries no use-case naming suffix.
//
// Calendar dates: Price List Line effective dates are calendar dates stored
// as UTC midnight in DATETIME(3) columns and compared by their ISO
// `YYYY-MM-DD` key (ADR-005 §6). "Today" is never derived here — it always
// comes from `getCompanyCurrentDate()` in the Company's Time Zone (TZ-002).
//
// Decimals: `price`/`minimumQuantity` are exact decimal strings (sales.prisma
// DECIMAL columns, mirrored by the entity), compared via `BigInt` on a common
// scale — never a JS `number` — mirroring Accounting's `DecimalValue`
// arithmetic (a per-module copy; cross-module Domain imports are forbidden).
import { PriceListLine } from "../domain/entities/price-list-line.entity";

const UNSIGNED_DECIMAL = /^\d+(\.\d+)?$/;

/** True for a well-formed, non-negative decimal string (no sign, no exponent), mirroring Inventory's own `isNonNegativeDecimalString`. */
export function isNonNegativeDecimalString(value: string): boolean {
  return UNSIGNED_DECIMAL.test(value);
}

function fractionalDigits(value: string): number {
  const dot = value.indexOf(".");
  return dot === -1 ? 0 : value.length - dot - 1;
}

function toScaledBigInt(value: string, scale: number): bigint {
  const [whole, fraction = ""] = value.split(".");
  return BigInt(`${whole}${fraction.padEnd(scale, "0")}`);
}

/** Exact comparison of two non-negative decimal strings: -1, 0, or 1. Both must already satisfy `isNonNegativeDecimalString`. */
export function compareDecimalStrings(a: string, b: string): number {
  const scale = Math.max(fractionalDigits(a), fractionalDigits(b));
  const left = toScaledBigInt(a, scale);
  const right = toScaledBigInt(b, scale);
  return left === right ? 0 : left < right ? -1 : 1;
}

/** The ISO `YYYY-MM-DD` calendar date a stored/entered effective date represents (UTC midnight, ADR-005 §6). */
export function toCalendarDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** The UTC-midnight `Date` persisted for a `YYYY-MM-DD` calendar date. */
export function fromCalendarDate(calendarDate: string): Date {
  return new Date(`${calendarDate}T00:00:00.000Z`);
}

/** The calendar date one day before `calendarDate`. */
export function previousCalendarDate(calendarDate: string): string {
  const date = fromCalendarDate(calendarDate);
  date.setUTCDate(date.getUTCDate() - 1);
  return toCalendarDate(date);
}

/** Whether two inclusive date ranges share at least one day; a `null` end is open-ended (Ch.46.5). */
export function dateRangesOverlap(
  startA: string,
  endA: string | null,
  startB: string,
  endB: string | null,
): boolean {
  const aStartsBeforeBEnds = endB === null || startA <= endB;
  const bStartsBeforeAEnds = endA === null || startB <= endA;
  return aStartsBeforeBEnds && bStartsBeforeAEnds;
}

export type PriceListLineState = "future" | "effective" | "ended";

/**
 * A line's state relative to the Company's current date (PRC-007):
 * future — starts after today; ended — its inclusive end date is before
 * today; effective — otherwise (today falls within its inclusive range).
 */
export function priceListLineState(line: PriceListLine, today: string): PriceListLineState {
  if (toCalendarDate(line.effectiveStartDate) > today) {
    return "future";
  }
  if (line.effectiveEndDate !== null && toCalendarDate(line.effectiveEndDate) < today) {
    return "ended";
  }
  return "effective";
}

/** A line's identity and effective range as PRC-001 compares them. */
export interface PriceListLineSlot {
  minimumQuantity: string;
  effectiveStartDate: string;
  effectiveEndDate: string | null;
}

/** The first existing line (same Product, as listed by the caller) whose minimum quantity equals `candidate`'s and whose inclusive range overlaps it (PRC-001), ignoring `excludeLineUuid` (the line being changed). */
export function findOverlappingLine(
  existing: PriceListLine[],
  candidate: PriceListLineSlot,
  excludeLineUuid?: string,
): PriceListLine | undefined {
  return existing.find(
    (line) =>
      line.uuid !== excludeLineUuid &&
      compareDecimalStrings(line.minimumQuantity, candidate.minimumQuantity) === 0 &&
      dateRangesOverlap(
        toCalendarDate(line.effectiveStartDate),
        line.effectiveEndDate === null ? null : toCalendarDate(line.effectiveEndDate),
        candidate.effectiveStartDate,
        candidate.effectiveEndDate,
      ),
  );
}
