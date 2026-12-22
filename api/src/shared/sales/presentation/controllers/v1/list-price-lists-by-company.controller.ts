import { Request, Response } from "express";
import { listPriceListsByCompany } from "../../../business/list-price-lists-by-company.service";
import { SalesDependencies } from "../../../business/sales.composition";
import { listPriceListsByCompanyQuerySchema } from "../../dto/requests/list-price-lists-query.dto";
import { toPriceListResponse } from "../../dto/responses/price-list.response.dto";
import { getAuthenticatedContext } from "../../support/authenticated-context";
import { handleDomainErrors } from "../../support/handle-domain-errors";
import { sendData, sendError } from "../../support/response-envelope";

/** `GET /api/v1/price-lists?companyUuid=` — lists a Company's Price Lists (00_BUSINESS_RULES.md Ch.46, PRC-004). */
export function listPriceListsByCompanyController(deps: SalesDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) {
      return;
    }

    const query = listPriceListsByCompanyQuerySchema.safeParse(req.query);
    if (!query.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", query.error.issues);
      return;
    }

    const priceLists = await listPriceListsByCompany(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        companyUuid: query.data.companyUuid,
      },
      deps,
    );

    sendData(res, 200, priceLists.map(toPriceListResponse));
  });
}
