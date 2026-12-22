import { Request, Response } from "express";
import { addPriceListLine } from "../../../business/add-price-list-line.service";
import { SalesDependencies } from "../../../business/sales.composition";
import { priceListUuidParamSchema } from "../../dto/requests/price-list-common.schema";
import { addPriceListLineRequestSchema } from "../../dto/requests/add-price-list-line.dto";
import { toPriceListLineResponse } from "../../dto/responses/price-list-line.response.dto";
import { getAuthenticatedContext } from "../../support/authenticated-context";
import { handleDomainErrors } from "../../support/handle-domain-errors";
import { sendData, sendError } from "../../support/response-envelope";

/** `POST /api/v1/price-lists/:priceListUuid/lines` — adds a Price List Line (00_BUSINESS_RULES.md Ch.46.3/PRC-001/PRC-003/PRC-004/PRC-007). */
export function addPriceListLineController(deps: SalesDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) {
      return;
    }

    const params = priceListUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const body = addPriceListLineRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const line = await addPriceListLine(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        priceListUuid: params.data.priceListUuid,
        productUuid: body.data.productUuid,
        price: body.data.price,
        minimumQuantity: body.data.minimumQuantity,
        effectiveStartDate: body.data.effectiveStartDate,
        effectiveEndDate: body.data.effectiveEndDate,
      },
      deps,
    );

    sendData(res, 201, toPriceListLineResponse(line));
  });
}
