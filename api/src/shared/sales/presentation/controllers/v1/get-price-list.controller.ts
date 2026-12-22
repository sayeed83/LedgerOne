import { Request, Response } from "express";
import { getPriceList } from "../../../business/get-price-list.service";
import { SalesDependencies } from "../../../business/sales.composition";
import { priceListUuidParamSchema } from "../../dto/requests/price-list-common.schema";
import { toPriceListResponse } from "../../dto/responses/price-list.response.dto";
import { getAuthenticatedContext } from "../../support/authenticated-context";
import { handleDomainErrors } from "../../support/handle-domain-errors";
import { sendData, sendError } from "../../support/response-envelope";

/** `GET /api/v1/price-lists/:priceListUuid` — fetches one Price List (00_BUSINESS_RULES.md Ch.46). */
export function getPriceListController(deps: SalesDependencies) {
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

    const priceList = await getPriceList(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        priceListUuid: params.data.priceListUuid,
      },
      deps,
    );

    sendData(res, 200, toPriceListResponse(priceList));
  });
}
