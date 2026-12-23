import type { IInventoryProductPricingContract } from "../../inventory/module.manifest";
import { CreateSalesOrderLineProps } from "../domain/entities/sales-order-line.entity";
import {
  InvalidSalesOrderLineError,
  ProductCompanyMismatchError,
  ProductNotFoundError,
} from "../domain/errors/sales.errors";
import { compareDecimalStrings, isNonNegativeDecimalString } from "./price-list-line-rules";

export interface SalesOrderLineInput {
  productUuid: string;
  warehouseUuid: string;
  priceListUuid?: string | null;
  quantityOrdered: string;
  unitPrice: string;
  isManualPrice?: boolean;
  description?: string | null;
}

const QTY_SCALE = 6;
const PRICE_SCALE = 4;
const TOTAL_SCALE = QTY_SCALE + PRICE_SCALE;

function scaled(value: string, scale: number): bigint {
  const [whole, fraction = ""] = value.split(".");
  return BigInt(`${whole}${fraction.padEnd(scale, "0").slice(0, scale)}`);
}

function formatScaled(value: bigint, scale: number): string {
  const str = value.toString().padStart(scale + 1, "0");
  const whole = str.slice(0, -scale);
  const fraction = str.slice(-scale).replace(/0+$/, "");
  return fraction ? `${whole}.${fraction}` : whole;
}

export function subtractQuantities(a: string, b: string): string {
  const diff = scaled(a, QTY_SCALE) - scaled(b, QTY_SCALE);
  return diff <= 0n ? "0" : formatScaled(diff, QTY_SCALE);
}

export function computeOrderTotalScaled(lines: Array<{ quantityOrdered: string; unitPrice: string }>): bigint {
  let total = 0n;
  for (const line of lines) {
    total += scaled(line.quantityOrdered, QTY_SCALE) * scaled(line.unitPrice, PRICE_SCALE);
  }
  return total;
}

export function creditLimitScaled(creditLimit: string): bigint {
  return scaled(creditLimit, PRICE_SCALE) * 10n ** BigInt(QTY_SCALE);
}

export function formatOrderTotal(totalScaled: bigint): string {
  return formatScaled(totalScaled, TOTAL_SCALE);
}

export async function prepareSalesOrderLines(
  input: {
    tenantId: bigint;
    companyUuid: string;
    lines: SalesOrderLineInput[];
    createdBy?: bigint | null;
  },
  deps: { inventoryProductPricing: IInventoryProductPricingContract },
): Promise<CreateSalesOrderLineProps[]> {
  if (input.lines.length === 0) {
    throw new InvalidSalesOrderLineError("A Sales Order must include at least one line item.");
  }

  const prepared: CreateSalesOrderLineProps[] = [];
  for (const line of input.lines) {
    if (!isNonNegativeDecimalString(line.quantityOrdered) || compareDecimalStrings(line.quantityOrdered, "0") <= 0) {
      throw new InvalidSalesOrderLineError(
        `Sales Order line quantity '${line.quantityOrdered}' must be greater than zero.`,
      );
    }
    if (!isNonNegativeDecimalString(line.unitPrice)) {
      throw new InvalidSalesOrderLineError(`Sales Order line unitPrice '${line.unitPrice}' must be non-negative.`);
    }
    if (!line.warehouseUuid.trim()) {
      throw new InvalidSalesOrderLineError("Sales Order line warehouseUuid is required for Stock reservation.");
    }

    const facts = await deps.inventoryProductPricing.getProductPricingFacts(input.tenantId, line.productUuid);
    if (!facts) {
      throw new ProductNotFoundError(line.productUuid);
    }
    if (facts.companyUuid !== input.companyUuid) {
      throw new ProductCompanyMismatchError(line.productUuid, input.companyUuid);
    }

    prepared.push({
      productUuid: line.productUuid,
      warehouseUuid: line.warehouseUuid,
      priceListUuid: line.priceListUuid ?? null,
      quantityOrdered: line.quantityOrdered,
      unitPrice: line.unitPrice,
      isManualPrice: line.isManualPrice ?? false,
      description: line.description ?? null,
      createdBy: input.createdBy ?? null,
    });
  }

  return prepared;
}
