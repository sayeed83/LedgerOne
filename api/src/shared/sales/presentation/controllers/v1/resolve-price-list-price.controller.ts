import { Request, Response } from "express";
import { resolvePriceListPrice } from "../../../business/resolve-price-list-price.service";
import { SalesDependencies } from "../../../business/sales.composition";
import { priceListUuidParamSchema } from "../../dto/requests/price-list-common.schema";
import { resolvePriceListPriceQuerySchema } from "../../dto/requests/resolve-price-list-price-query.dto";
import { toPriceListLineResponse } from "../../dto/responses/price-list-line.response.dto";
import { getAuthenticatedContext } from "../../support/authenticated-context";
import { handleDomainErrors } from "../../support/handle-domain-errors";
import { sendData, sendError } from "../../support/response-envelope";

/** `GET /api/v1/price-lists/:priceListUuid/resolve?productUuid=&quantity=&transactionDate=` — resolves the applicable Price List Line (or `null`) (00_BUSINESS_RULES.md Ch.46.7 PRC-002/PRC-003). */
export function resolvePriceListPriceController(deps: SalesDependencies) {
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

    const query = resolvePriceListPriceQuerySchema.safeParse(req.query);
    if (!query.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", query.error.issues);
      return;
    }

    const line = await resolvePriceListPrice(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        priceListUuid: params.data.priceListUuid,
        productUuid: query.data.productUuid,
        quantity: query.data.quantity,
        transactionDate: query.data.transactionDate,
      },
      deps,
    );

    sendData(res, 200, line ? toPriceListLineResponse(line) : null);
  });
}
