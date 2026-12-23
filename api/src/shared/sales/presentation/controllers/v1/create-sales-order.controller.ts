import { Request, Response } from "express";
import { createSalesOrder } from "../../../business/create-sales-order.service";
import { SalesDependencies } from "../../../business/sales.composition";
import { createSalesOrderRequestSchema } from "../../dto/requests/sales-order.dto";
import { toSalesOrderResponse } from "../../dto/responses/sales-order.response.dto";
import { getAuthenticatedContext } from "../../support/authenticated-context";
import { handleDomainErrors } from "../../support/handle-domain-errors";
import { sendData, sendError } from "../../support/response-envelope";

export function createSalesOrderController(deps: SalesDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const body = createSalesOrderRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const order = await createSalesOrder({ tenantId: context.tenantId, userUuid: context.userUuid, ...body.data }, deps);
    sendData(res, 201, toSalesOrderResponse(order));
  });
}
