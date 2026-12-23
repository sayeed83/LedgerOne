import { Request, Response } from "express";
import { confirmSalesOrder } from "../../../business/confirm-sales-order.service";
import { cancelSalesOrder } from "../../../business/cancel-sales-order.service";
import { SalesDependencies } from "../../../business/sales.composition";
import { confirmSalesOrderRequestSchema, salesOrderUuidParamSchema } from "../../dto/requests/sales-order.dto";
import { toSalesOrderResponse } from "../../dto/responses/sales-order.response.dto";
import { getAuthenticatedContext } from "../../support/authenticated-context";
import { handleDomainErrors } from "../../support/handle-domain-errors";
import { sendData, sendError } from "../../support/response-envelope";

export function confirmSalesOrderController(deps: SalesDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = salesOrderUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const body = confirmSalesOrderRequestSchema.safeParse(req.body ?? {});
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const order = await confirmSalesOrder(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        salesOrderUuid: params.data.salesOrderUuid,
        allowCreditOverride: body.data.allowCreditOverride,
      },
      deps,
    );
    sendData(res, 200, toSalesOrderResponse(order));
  });
}

export function cancelSalesOrderController(deps: SalesDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = salesOrderUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const order = await cancelSalesOrder(
      { tenantId: context.tenantId, userUuid: context.userUuid, salesOrderUuid: params.data.salesOrderUuid },
      deps,
    );
    sendData(res, 200, toSalesOrderResponse(order));
  });
}
