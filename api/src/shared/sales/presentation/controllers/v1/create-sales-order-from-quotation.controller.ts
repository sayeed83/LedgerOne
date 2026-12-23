import { Request, Response } from "express";
import { createSalesOrderFromQuotation } from "../../../business/create-sales-order-from-quotation.service";
import { SalesDependencies } from "../../../business/sales.composition";
import { createSalesOrderFromQuotationRequestSchema } from "../../dto/requests/sales-order.dto";
import { toSalesOrderResponse } from "../../dto/responses/sales-order.response.dto";
import { getAuthenticatedContext } from "../../support/authenticated-context";
import { handleDomainErrors } from "../../support/handle-domain-errors";
import { sendData, sendError } from "../../support/response-envelope";

export function createSalesOrderFromQuotationController(deps: SalesDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const body = createSalesOrderFromQuotationRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const order = await createSalesOrderFromQuotation(
      { tenantId: context.tenantId, userUuid: context.userUuid, ...body.data },
      deps,
    );
    sendData(res, 201, toSalesOrderResponse(order));
  });
}
