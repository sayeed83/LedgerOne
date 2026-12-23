import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import type { IInventoryProductPricingContract } from "../../inventory/module.manifest";
import { CreateQuotationLineProps } from "../domain/entities/quotation-line.entity";
import {
  InvalidQuotationLineError,
  PriceListNotFoundError,
  ProductCompanyMismatchError,
  ProductNotFoundError,
  ProductWithoutBaseUnitError,
  QuotationPriceListCompanyMismatchError,
  QuotationPriceNotFoundError,
} from "../domain/errors/sales.errors";
import { ISalesRepository } from "../domain/interfaces/sales-repository.interface";
import { compareDecimalStrings, isNonNegativeDecimalString, toCalendarDate } from "./price-list-line-rules";
import { QUOTATION_PERMISSIONS, requireQuotationPermission } from "./quotation-authorization";

export interface QuotationLineInput {
  productUuid: string;
  quantity: string;
  priceListUuid?: string | null;
  unitPrice?: string;
  isManualPrice?: boolean;
  description?: string | null;
}

export interface PrepareQuotationLinesDeps {
  repository: ISalesRepository;
  inventoryProductPricing: IInventoryProductPricingContract;
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
}

/**
 * Validates and resolves every Quotation Line (Ch.47.8, ADR-010 §2–3):
 * - non-empty list, positive quantity, valid Product owned by the Company with a base Unit;
 * - if `isManualPrice` is true, checks `sales.quotation.override_price` (MOD-071) and requires non-negative `unitPrice`;
 * - otherwise resolves the unit price from the supplied `priceListUuid` on `quotationDate` for `quantity`.
 */
export async function prepareQuotationLines(
  input: {
    tenantId: bigint;
    userUuid: string;
    companyUuid: string;
    quotationDate: string;
    lines: QuotationLineInput[];
    createdBy?: bigint | null;
  },
  deps: PrepareQuotationLinesDeps,
): Promise<CreateQuotationLineProps[]> {
  if (input.lines.length === 0) {
    throw new InvalidQuotationLineError("A Quotation must include at least one line item.");
  }

  const hasManualPrice = input.lines.some((line) => line.isManualPrice === true);
  if (hasManualPrice) {
    await requireQuotationPermission(
      deps.authorizationPermissionCheck,
      input.tenantId,
      input.userUuid,
      QUOTATION_PERMISSIONS.overridePrice,
    );
  }

  const prepared: CreateQuotationLineProps[] = [];
  for (const line of input.lines) {
    if (!isNonNegativeDecimalString(line.quantity) || compareDecimalStrings(line.quantity, "0") <= 0) {
      throw new InvalidQuotationLineError(`Quotation line quantity '${line.quantity}' must be greater than zero.`);
    }

    const facts = await deps.inventoryProductPricing.getProductPricingFacts(input.tenantId, line.productUuid);
    if (!facts) {
      throw new ProductNotFoundError(line.productUuid);
    }
    if (facts.companyUuid !== input.companyUuid) {
      throw new ProductCompanyMismatchError(line.productUuid, input.companyUuid);
    }
    if (!facts.hasBaseUnit) {
      throw new ProductWithoutBaseUnitError(line.productUuid);
    }

    const isManual = line.isManualPrice === true;
    let unitPrice: string;
    let priceListUuid: string | null = line.priceListUuid ?? null;

    if (isManual) {
      if (!line.unitPrice || !isNonNegativeDecimalString(line.unitPrice)) {
        throw new InvalidQuotationLineError("Manual Quotation line price must be a non-negative amount.");
      }
      unitPrice = line.unitPrice;
    } else {
      if (!priceListUuid) {
        throw new InvalidQuotationLineError(
          "Each non-manual Quotation line must reference a Price List (Ch.47.8).",
        );
      }
      const priceList = await deps.repository.findPriceListByUuid(input.tenantId, priceListUuid);
      if (!priceList) {
        throw new PriceListNotFoundError(priceListUuid);
      }
      if (priceList.companyUuid !== input.companyUuid) {
        throw new QuotationPriceListCompanyMismatchError(priceListUuid, input.companyUuid);
      }

      const candidates = await deps.repository.listPriceListLines(input.tenantId, priceList.id, line.productUuid);
      let matchedPrice: string | null = null;
      let matchedMinQty: string | null = null;
      for (const candidate of candidates) {
        const start = toCalendarDate(candidate.effectiveStartDate);
        const end = candidate.effectiveEndDate === null ? null : toCalendarDate(candidate.effectiveEndDate);
        const effectiveOnDate = start <= input.quotationDate && (end === null || input.quotationDate <= end);
        if (!effectiveOnDate || compareDecimalStrings(candidate.minimumQuantity, line.quantity) > 0) {
          continue;
        }
        if (matchedMinQty === null || compareDecimalStrings(candidate.minimumQuantity, matchedMinQty) > 0) {
          matchedMinQty = candidate.minimumQuantity;
          matchedPrice = candidate.price;
        }
      }

      if (matchedPrice === null) {
        throw new QuotationPriceNotFoundError(line.productUuid, priceListUuid);
      }
      unitPrice = matchedPrice;
    }

    prepared.push({
      productUuid: line.productUuid,
      priceListUuid,
      quantity: line.quantity,
      unitPrice,
      isManualPrice: isManual,
      description: line.description ?? null,
      createdBy: input.createdBy ?? null,
    });
  }

  return prepared;
}
