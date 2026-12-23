import { Request, Response } from "express";
import { updateQuotation } from "../../../business/update-quotation.service";
import { SalesDependencies } from "../../../business/sales.composition";
import { quotationUuidParamSchema, updateQuotationRequestSchema } from "../../dto/requests/quotation.dto";
import { toQuotationResponse } from "../../dto/responses/quotation.response.dto";
import { getAuthenticatedContext } from "../../support/authenticated-context";
import { handleDomainErrors } from "../../support/handle-domain-errors";
import { sendData, sendError } from "../../support/response-envelope";

export function updateQuotationController(deps: SalesDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = quotationUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const body = updateQuotationRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const quotation = await updateQuotation(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        quotationUuid: params.data.quotationUuid,
        ...body.data,
      },
      deps,
    );
    sendData(res, 200, toQuotationResponse(quotation));
  });
}
