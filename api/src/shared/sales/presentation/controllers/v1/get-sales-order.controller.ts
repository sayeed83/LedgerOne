import { Request, Response } from "express";
import { getSalesOrder, listSalesOrdersByCompany } from "../../../business/get-sales-order.service";
import { SalesDependencies } from "../../../business/sales.composition";
import { listSalesOrdersByCompanyQuerySchema, salesOrderUuidParamSchema } from "../../dto/requests/sales-order.dto";
import { toSalesOrderResponse } from "../../dto/responses/sales-order.response.dto";
import { getAuthenticatedContext } from "../../support/authenticated-context";
import { handleDomainErrors } from "../../support/handle-domain-errors";
import { sendData, sendError } from "../../support/response-envelope";

export function getSalesOrderController(deps: SalesDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = salesOrderUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const order = await getSalesOrder(
      { tenantId: context.tenantId, userUuid: context.userUuid, salesOrderUuid: params.data.salesOrderUuid },
      deps,
    );
    sendData(res, 200, toSalesOrderResponse(order));
  });
}

export function listSalesOrdersByCompanyController(deps: SalesDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const query = listSalesOrdersByCompanyQuerySchema.safeParse(req.query);
    if (!query.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", query.error.issues);
      return;
    }

    const orders = await listSalesOrdersByCompany(
      { tenantId: context.tenantId, userUuid: context.userUuid, companyUuid: query.data.companyUuid },
      deps,
    );
    sendData(res, 200, orders.map(toSalesOrderResponse));
  });
}
