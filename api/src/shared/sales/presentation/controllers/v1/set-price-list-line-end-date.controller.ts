import { Request, Response } from "express";
import { setPriceListLineEndDate } from "../../../business/set-price-list-line-end-date.service";
import { SalesDependencies } from "../../../business/sales.composition";
import { priceListLineParamsSchema } from "../../dto/requests/price-list-common.schema";
import { setPriceListLineEndDateRequestSchema } from "../../dto/requests/set-price-list-line-end-date.dto";
import { toPriceListLineResponse } from "../../dto/responses/price-list-line.response.dto";
import { getAuthenticatedContext } from "../../support/authenticated-context";
import { handleDomainErrors } from "../../support/handle-domain-errors";
import { sendData, sendError } from "../../support/response-envelope";

/** `PUT /api/v1/price-lists/:priceListUuid/lines/:lineUuid/end-date` — sets, moves, or clears (`null`) a Price List Line's end date (00_BUSINESS_RULES.md Ch.46.7 PRC-007(c)). */
export function setPriceListLineEndDateController(deps: SalesDependencies) {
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

    const body = setPriceListLineEndDateRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const line = await setPriceListLineEndDate(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        priceListUuid: params.data.priceListUuid,
        lineUuid: params.data.lineUuid,
        effectiveEndDate: body.data.effectiveEndDate,
      },
      deps,
    );

    sendData(res, 200, toPriceListLineResponse(line));
  });
}
