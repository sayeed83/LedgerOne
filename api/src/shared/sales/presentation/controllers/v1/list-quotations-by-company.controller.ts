import { Request, Response } from "express";
import { listQuotationsByCompany } from "../../../business/list-quotations-by-company.service";
import { SalesDependencies } from "../../../business/sales.composition";
import { listQuotationsByCompanyQuerySchema } from "../../dto/requests/quotation.dto";
import { toQuotationResponse } from "../../dto/responses/quotation.response.dto";
import { getAuthenticatedContext } from "../../support/authenticated-context";
import { handleDomainErrors } from "../../support/handle-domain-errors";
import { sendData, sendError } from "../../support/response-envelope";

export function listQuotationsByCompanyController(deps: SalesDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const query = listQuotationsByCompanyQuerySchema.safeParse(req.query);
    if (!query.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", query.error.issues);
      return;
    }

    const quotations = await listQuotationsByCompany(
      { tenantId: context.tenantId, userUuid: context.userUuid, companyUuid: query.data.companyUuid },
      deps,
    );
    sendData(res, 200, quotations.map(toQuotationResponse));
  });
}
