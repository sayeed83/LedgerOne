import { Request, Response } from "express";
import { updatePriceListLine } from "../../../business/update-price-list-line.service";
import { SalesDependencies } from "../../../business/sales.composition";
import { priceListLineParamsSchema } from "../../dto/requests/price-list-common.schema";
import { updatePriceListLineRequestSchema } from "../../dto/requests/update-price-list-line.dto";
import { toPriceListLineResponse } from "../../dto/responses/price-list-line.response.dto";
import { getAuthenticatedContext } from "../../support/authenticated-context";
import { handleDomainErrors } from "../../support/handle-domain-errors";
import { sendData, sendError } from "../../support/response-envelope";

/** `PUT /api/v1/price-lists/:priceListUuid/lines/:lineUuid` — edits a future-dated Price List Line in place (00_BUSINESS_RULES.md Ch.46.7 PRC-007(b)). */
export function updatePriceListLineController(deps: SalesDependencies) {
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

    const body = updatePriceListLineRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const line = await updatePriceListLine(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        priceListUuid: params.data.priceListUuid,
        lineUuid: params.data.lineUuid,
        productUuid: body.data.productUuid,
        price: body.data.price,
        minimumQuantity: body.data.minimumQuantity,
        effectiveStartDate: body.data.effectiveStartDate,
        effectiveEndDate: body.data.effectiveEndDate,
      },
      deps,
    );

    sendData(res, 200, toPriceListLineResponse(line));
  });
}
