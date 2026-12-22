// Business layer — resolves the applicable Price List Line for a Product,
// ordered quantity, and transaction date (00_BUSINESS_RULES.md Ch.46.7
// PRC-002/PRC-003): among the Price List's lines for that Product whose
// inclusive effective range contains the date, the line with the greatest
// minimum quantity not exceeding the quantity. Returns `null` when no line
// applies — the Price List supplies no default price and there is no
// fallback (PRC-002). The quantity is the transaction line's quantity in the
// Product's base Unit; converting an alternate Unit (UNT-002) is the calling
// transaction's concern (Ch.47-48), as are manual price overrides.
//
// Two applicable lines sharing a minimum quantity would violate PRC-001; that
// is reported loudly (PriceListLineOverlapError), never resolved by picking
// one (05_CODING_STANDARDS.md Ch.2.9).
import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PRICE_LIST_PERMISSIONS, requirePermission } from "./price-list-authorization";
import { ISalesRepository } from "../domain/interfaces/sales-repository.interface";
import { PriceListLine } from "../domain/entities/price-list-line.entity";
import { InvalidPriceResolutionQuantityError, PriceListLineOverlapError } from "../domain/errors/sales.errors";
import { compareDecimalStrings, isNonNegativeDecimalString, toCalendarDate } from "./price-list-line-rules";
import { loadPriceList } from "./price-list-line-guards";

export interface ResolvePriceListPriceInput {
  tenantId: bigint;
  /** The caller — server-derived identity (ADR-008 §6), checked against this operation's permission. */
  userUuid: string;
  priceListUuid: string;
  productUuid: string;
  /** Ordered quantity in the Product's base Unit. */
  quantity: string;
  /** The transaction date (calendar date, UTC midnight — ADR-005 §6). */
  transactionDate: Date;
}

export interface ResolvePriceListPriceDeps {
  repository: ISalesRepository;
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
}

export async function resolvePriceListPrice(
  input: ResolvePriceListPriceInput,
  deps: ResolvePriceListPriceDeps,
): Promise<PriceListLine | null> {
  await requirePermission(deps.authorizationPermissionCheck, input.tenantId, input.userUuid, PRICE_LIST_PERMISSIONS.view);
  if (!isNonNegativeDecimalString(input.quantity)) {
    throw new InvalidPriceResolutionQuantityError(input.quantity);
  }

  const priceList = await loadPriceList(deps.repository, input.tenantId, input.priceListUuid);
  const lines = await deps.repository.listPriceListLines(input.tenantId, priceList.id, input.productUuid);
  const date = toCalendarDate(input.transactionDate);

  let applicable: PriceListLine | null = null;
  for (const line of lines) {
    const start = toCalendarDate(line.effectiveStartDate);
    const end = line.effectiveEndDate === null ? null : toCalendarDate(line.effectiveEndDate);
    const effectiveOnDate = start <= date && (end === null || date <= end);
    if (!effectiveOnDate || compareDecimalStrings(line.minimumQuantity, input.quantity) > 0) {
      continue;
    }
    if (applicable === null) {
      applicable = line;
      continue;
    }
    const order = compareDecimalStrings(line.minimumQuantity, applicable.minimumQuantity);
    if (order === 0) {
      throw new PriceListLineOverlapError(input.productUuid, line.minimumQuantity, applicable.uuid);
    }
    if (order > 0) {
      applicable = line;
    }
  }
  return applicable;
}
