import { Request, Response } from "express";
import { replacePriceListLinePrice } from "../../../business/replace-price-list-line-price.service";
import { SalesDependencies } from "../../../business/sales.composition";
import { priceListLineParamsSchema } from "../../dto/requests/price-list-common.schema";
import { replacePriceListLinePriceRequestSchema } from "../../dto/requests/replace-price-list-line-price.dto";
import { toPriceListLineResponse } from "../../dto/responses/price-list-line.response.dto";
import { getAuthenticatedContext } from "../../support/authenticated-context";
import { handleDomainErrors } from "../../support/handle-domain-errors";
import { sendData, sendError } from "../../support/response-envelope";

/** `POST /api/v1/price-lists/:priceListUuid/lines/:lineUuid/replace` — atomically ends an effective line and adds a replacement line with the new price (00_BUSINESS_RULES.md Ch.46.5/PRC-007, ADR-007). */
export function replacePriceListLinePriceController(deps: SalesDependencies) {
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

    const body = replacePriceListLinePriceRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const result = await replacePriceListLinePrice(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        priceListUuid: params.data.priceListUuid,
        lineUuid: params.data.lineUuid,
        price: body.data.price,
        effectiveStartDate: body.data.effectiveStartDate,
        effectiveEndDate: body.data.effectiveEndDate,
      },
      deps,
    );

    sendData(res, 200, {
      endedLine: toPriceListLineResponse(result.endedLine),
      replacementLine: toPriceListLineResponse(result.replacementLine),
    });
  });
}
