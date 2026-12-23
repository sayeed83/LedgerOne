// Resolves the single effective Tax Rule for a Tax Group on a given
// transaction date (00_BUSINESS_RULES.md Ch.66.8, Ch.68.7 TXR-002, ADR-029).
import { TaxRule } from "../domain/entities/tax-rule.entity";
import { TaxGroupNotFoundError, TaxRuleNotFoundError } from "../domain/errors/accounting.errors";
import { IAccountingRepository } from "../domain/interfaces/accounting-repository.interface";

function toCalendarDayMs(date: Date): number {
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

export async function resolveTaxRule(
  input: { tenantId: bigint; taxGroupUuid: string; transactionDate: Date },
  deps: { repository: IAccountingRepository },
): Promise<TaxRule> {
  const taxGroup = await deps.repository.findTaxGroupByUuid(input.tenantId, input.taxGroupUuid);
  if (!taxGroup) {
    throw new TaxGroupNotFoundError(input.taxGroupUuid);
  }

  const rules = await deps.repository.listTaxRules(input.tenantId, taxGroup.id);
  const targetMs = toCalendarDayMs(input.transactionDate);

  const match = rules.find((rule) => {
    const fromMs = toCalendarDayMs(rule.effectiveFrom);
    const toMs = rule.effectiveTo ? toCalendarDayMs(rule.effectiveTo) : null;
    return targetMs >= fromMs && (toMs === null || targetMs <= toMs);
  });

  if (!match) {
    throw new TaxRuleNotFoundError(
      `${input.taxGroupUuid}@${input.transactionDate.toISOString().slice(0, 10)}`,
    );
  }

  return match;
}
