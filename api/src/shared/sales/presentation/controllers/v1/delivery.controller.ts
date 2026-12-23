import { Request, Response } from "express";
import {
  createDelivery,
  dispatchDelivery,
  getDelivery,
  listDeliveriesByCompany,
  markDeliveryDelivered,
} from "../../../business/delivery.service";
import { SalesDependencies } from "../../../business/sales.composition";
import {
  createDeliveryRequestSchema,
  deliveryUuidParamSchema,
  listDeliveriesQuerySchema,
} from "../../dto/requests/delivery.dto";
import { toDeliveryResponse } from "../../dto/responses/delivery.response.dto";
import { getAuthenticatedContext } from "../../support/authenticated-context";
import { handleDomainErrors } from "../../support/handle-domain-errors";
import { sendData, sendError } from "../../support/response-envelope";

export function createDeliveryController(deps: SalesDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const body = createDeliveryRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const delivery = await createDelivery({ tenantId: context.tenantId, userUuid: context.userUuid, ...body.data }, deps);
    sendData(res, 201, toDeliveryResponse(delivery));
  });
}

export function getDeliveryController(deps: SalesDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = deliveryUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const delivery = await getDelivery(
      { tenantId: context.tenantId, userUuid: context.userUuid, deliveryUuid: params.data.deliveryUuid },
      deps,
    );
    sendData(res, 200, toDeliveryResponse(delivery));
  });
}

export function listDeliveriesController(deps: SalesDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const query = listDeliveriesQuerySchema.safeParse(req.query);
    if (!query.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", query.error.issues);
      return;
    }

    const deliveries = await listDeliveriesByCompany(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        companyUuid: query.data.companyUuid,
        salesOrderUuid: query.data.salesOrderUuid,
      },
      deps,
    );
    sendData(res, 200, deliveries.map(toDeliveryResponse));
  });
}

export function dispatchDeliveryController(deps: SalesDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = deliveryUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const delivery = await dispatchDelivery(
      { tenantId: context.tenantId, userUuid: context.userUuid, deliveryUuid: params.data.deliveryUuid },
      deps,
    );
    sendData(res, 200, toDeliveryResponse(delivery));
  });
}

export function markDeliveryDeliveredController(deps: SalesDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = deliveryUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const delivery = await markDeliveryDelivered(
      { tenantId: context.tenantId, userUuid: context.userUuid, deliveryUuid: params.data.deliveryUuid },
      deps,
    );
    sendData(res, 200, toDeliveryResponse(delivery));
  });
}
