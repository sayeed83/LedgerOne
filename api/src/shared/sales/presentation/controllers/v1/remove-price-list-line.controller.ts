import { Request, Response } from "express";
import { removePriceListLine } from "../../../business/remove-price-list-line.service";
import { SalesDependencies } from "../../../business/sales.composition";
import { priceListLineParamsSchema } from "../../dto/requests/price-list-common.schema";
import { getAuthenticatedContext } from "../../support/authenticated-context";
import { handleDomainErrors } from "../../support/handle-domain-errors";
import { sendError, sendNoContent } from "../../support/response-envelope";

/** `DELETE /api/v1/price-lists/:priceListUuid/lines/:lineUuid` — soft-deletes a future-dated Price List Line (00_BUSINESS_RULES.md Ch.46.7 PRC-007(b)). */
export function removePriceListLineController(deps: SalesDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) {
      return;
    }

    const params = priceListLineParamsSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    await removePriceListLine(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        priceListUuid: params.data.priceListUuid,
        lineUuid: params.data.lineUuid,
      },
      deps,
    );

    sendNoContent(res);
  });
}
