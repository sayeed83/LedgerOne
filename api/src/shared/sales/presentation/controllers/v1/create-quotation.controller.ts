import { Request, Response } from "express";
import { createQuotation } from "../../../business/create-quotation.service";
import { SalesDependencies } from "../../../business/sales.composition";
import { createQuotationRequestSchema } from "../../dto/requests/quotation.dto";
import { toQuotationResponse } from "../../dto/responses/quotation.response.dto";
import { getAuthenticatedContext } from "../../support/authenticated-context";
import { handleDomainErrors } from "../../support/handle-domain-errors";
import { sendData, sendError } from "../../support/response-envelope";

export function createQuotationController(deps: SalesDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const body = createQuotationRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const quotation = await createQuotation(
      { tenantId: context.tenantId, userUuid: context.userUuid, ...body.data },
      deps,
    );
    sendData(res, 201, toQuotationResponse(quotation));
  });
}
