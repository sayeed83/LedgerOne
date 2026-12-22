import { Request, Response } from "express";
import { updatePriceList } from "../../../business/update-price-list.service";
import { SalesDependencies } from "../../../business/sales.composition";
import { priceListUuidParamSchema } from "../../dto/requests/price-list-common.schema";
import { updatePriceListRequestSchema } from "../../dto/requests/update-price-list.dto";
import { toPriceListResponse } from "../../dto/responses/price-list.response.dto";
import { getAuthenticatedContext } from "../../support/authenticated-context";
import { handleDomainErrors } from "../../support/handle-domain-errors";
import { sendData, sendError } from "../../support/response-envelope";

/** `PUT /api/v1/price-lists/:priceListUuid` — updates a Price List's name and/or Currency (00_BUSINESS_RULES.md Ch.46, PRC-006). */
export function updatePriceListController(deps: SalesDependencies) {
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

    const body = updatePriceListRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const priceList = await updatePriceList(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        priceListUuid: params.data.priceListUuid,
        name: body.data.name,
        currencyUuid: body.data.currencyUuid,
      },
      deps,
    );

    sendData(res, 200, toPriceListResponse(priceList));
  });
}
