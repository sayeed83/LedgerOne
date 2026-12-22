import { Request, Response } from "express";
import { createPriceList } from "../../../business/create-price-list.service";
import { SalesDependencies } from "../../../business/sales.composition";
import { createPriceListRequestSchema } from "../../dto/requests/create-price-list.dto";
import { toPriceListResponse } from "../../dto/responses/price-list.response.dto";
import { getAuthenticatedContext } from "../../support/authenticated-context";
import { handleDomainErrors } from "../../support/handle-domain-errors";
import { sendData, sendError } from "../../support/response-envelope";

/** `POST /api/v1/price-lists` — creates a Price List for a Company (00_BUSINESS_RULES.md Ch.46). */
export function createPriceListController(deps: SalesDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) {
      return;
    }

    const body = createPriceListRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const priceList = await createPriceList(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        companyUuid: body.data.companyUuid,
        name: body.data.name,
        currencyUuid: body.data.currencyUuid,
      },
      deps,
    );

    sendData(res, 201, toPriceListResponse(priceList));
  });
}
