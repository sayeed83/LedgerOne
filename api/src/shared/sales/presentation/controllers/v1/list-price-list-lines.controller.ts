import { Request, Response } from "express";
import { listPriceListLines } from "../../../business/list-price-list-lines.service";
import { SalesDependencies } from "../../../business/sales.composition";
import { priceListUuidParamSchema } from "../../dto/requests/price-list-common.schema";
import { listPriceListLinesQuerySchema } from "../../dto/requests/list-price-lists-query.dto";
import { toPriceListLineResponse } from "../../dto/responses/price-list-line.response.dto";
import { getAuthenticatedContext } from "../../support/authenticated-context";
import { handleDomainErrors } from "../../support/handle-domain-errors";
import { sendData, sendError } from "../../support/response-envelope";

/** `GET /api/v1/price-lists/:priceListUuid/lines` — lists a Price List's lines, optionally filtered by `?productUuid=`. */
export function listPriceListLinesController(deps: SalesDependencies) {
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

    const query = listPriceListLinesQuerySchema.safeParse(req.query);
    if (!query.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", query.error.issues);
      return;
    }

    const lines = await listPriceListLines(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        priceListUuid: params.data.priceListUuid,
        productUuid: query.data.productUuid,
      },
      deps,
    );

    sendData(res, 200, lines.map(toPriceListLineResponse));
  });
}
