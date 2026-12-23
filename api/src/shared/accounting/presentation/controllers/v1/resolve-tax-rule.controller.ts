import { Request, Response } from "express";
import { resolveTaxRule } from "../../../business/resolve-tax-rule.service";
import { AccountingDependencies } from "../../../business/accounting.composition";
import { resolveTaxRuleQuerySchema } from "../../dto/requests/resolve-tax-rule-query.dto";
import { tenantIdHeaderSchema } from "../../dto/requests/tenant-id-header.schema";
import { toTaxRuleResponse } from "../../dto/responses/tax-rule.response.dto";
import { handleDomainErrors } from "../../support/handle-domain-errors";
import { sendData, sendError } from "../../support/response-envelope";

/** `GET /api/v1/accounting/tax-rules/resolve` — date-based Tax Rule lookup (Ch.66.8, TXR-002, ADR-029). */
export function resolveTaxRuleController(deps: AccountingDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const header = tenantIdHeaderSchema.safeParse(req.headers);
    if (!header.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", header.error.issues);
      return;
    }

    const query = resolveTaxRuleQuerySchema.safeParse(req.query);
    if (!query.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", query.error.issues);
      return;
    }

    const rule = await resolveTaxRule(
      {
        tenantId: header.data["x-tenant-id"],
        taxGroupUuid: query.data.taxGroupUuid,
        transactionDate: query.data.transactionDate,
      },
      deps,
    );

    sendData(res, 200, toTaxRuleResponse(rule));
  });
}
