import { resolveTaxRule } from "./resolve-tax-rule.service";
import { TaxGroupNotFoundError, TaxRuleNotFoundError } from "../domain/errors/accounting.errors";
import { buildTaxGroup, buildTaxRule, createFakeAccountingRepository } from "./test-support/fixtures";

describe("resolveTaxRule (Ch.66.8, TXR-002, ADR-029)", () => {
  it("resolves the Tax Rule effective on a given transaction date", async () => {
    const repository = createFakeAccountingRepository();
    const taxGroup = buildTaxGroup({ id: 10n });
    const oldRule = buildTaxRule({
      uuid: "00000000-0000-0000-0000-000000000501",
      taxGroupId: 10n,
      effectiveFrom: new Date("2025-01-01T00:00:00.000Z"),
      effectiveTo: new Date("2025-06-30T00:00:00.000Z"),
    });
    const newRule = buildTaxRule({
      uuid: "00000000-0000-0000-0000-000000000502",
      taxGroupId: 10n,
      effectiveFrom: new Date("2025-07-01T00:00:00.000Z"),
      effectiveTo: null,
    });
    (repository.findTaxGroupByUuid as jest.Mock).mockResolvedValue(taxGroup);
    (repository.listTaxRules as jest.Mock).mockResolvedValue([newRule, oldRule]);

    const historical = await resolveTaxRule(
      { tenantId: 1n, taxGroupUuid: taxGroup.uuid, transactionDate: new Date("2025-03-15T00:00:00.000Z") },
      { repository },
    );
    expect(historical.uuid).toBe(oldRule.uuid);

    const current = await resolveTaxRule(
      { tenantId: 1n, taxGroupUuid: taxGroup.uuid, transactionDate: new Date("2026-01-10T00:00:00.000Z") },
      { repository },
    );
    expect(current.uuid).toBe(newRule.uuid);
  });

  it("throws TaxRuleNotFoundError when no rule covers the date and TaxGroupNotFoundError when missing", async () => {
    const repository = createFakeAccountingRepository();
    (repository.findTaxGroupByUuid as jest.Mock).mockResolvedValue(null);
    await expect(
      resolveTaxRule(
        { tenantId: 1n, taxGroupUuid: "missing", transactionDate: new Date("2025-03-15T00:00:00.000Z") },
        { repository },
      ),
    ).rejects.toBeInstanceOf(TaxGroupNotFoundError);

    const taxGroup = buildTaxGroup({ id: 10n });
    (repository.findTaxGroupByUuid as jest.Mock).mockResolvedValue(taxGroup);
    (repository.listTaxRules as jest.Mock).mockResolvedValue([
      buildTaxRule({
        taxGroupId: 10n,
        effectiveFrom: new Date("2026-01-01T00:00:00.000Z"),
        effectiveTo: null,
      }),
    ]);
    await expect(
      resolveTaxRule(
        { tenantId: 1n, taxGroupUuid: taxGroup.uuid, transactionDate: new Date("2024-01-01T00:00:00.000Z") },
        { repository },
      ),
    ).rejects.toBeInstanceOf(TaxRuleNotFoundError);
  });
});
