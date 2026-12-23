import { Request, Response } from "express";
import { PurchaseDependencies } from "../../../business/purchase.composition";
import {
  cancelPurchaseOrder,
  confirmPurchaseOrder,
  createPurchaseOrder,
  createPurchaseOrderFromRequest,
  getPurchaseOrder,
  listPurchaseOrdersByCompany,
  updatePurchaseOrder,
} from "../../../business/purchase-order.service";
import {
  createPurchaseOrderFromRequestSchema,
  createPurchaseOrderSchema,
  listPurchaseOrdersQuerySchema,
  purchaseOrderUuidParamSchema,
  updatePurchaseOrderSchema,
} from "../../dto/requests/purchase-order.dto";
import { toPurchaseOrderResponse } from "../../dto/responses/purchase-order.response.dto";
import { getAuthenticatedContext } from "../../support/authenticated-context";
import { handleDomainErrors } from "../../support/handle-domain-errors";
import { sendData, sendError } from "../../support/response-envelope";

export function createPurchaseOrderController(deps: PurchaseDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const body = createPurchaseOrderSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const result = await createPurchaseOrder({ tenantId: context.tenantId, userUuid: context.userUuid, ...body.data }, deps);
    sendData(res, 201, toPurchaseOrderResponse(result));
  });
}

export function createPurchaseOrderFromRequestController(deps: PurchaseDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const body = createPurchaseOrderFromRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const result = await createPurchaseOrderFromRequest({ tenantId: context.tenantId, userUuid: context.userUuid, ...body.data }, deps);
    sendData(res, 201, toPurchaseOrderResponse(result));
  });
}

export function getPurchaseOrderController(deps: PurchaseDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = purchaseOrderUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const result = await getPurchaseOrder(
      { tenantId: context.tenantId, userUuid: context.userUuid, purchaseOrderUuid: params.data.purchaseOrderUuid },
      deps,
    );
    sendData(res, 200, toPurchaseOrderResponse(result));
  });
}

export function listPurchaseOrdersController(deps: PurchaseDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const query = listPurchaseOrdersQuerySchema.safeParse(req.query);
    if (!query.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", query.error.issues);
      return;
    }

    const results = await listPurchaseOrdersByCompany(
      { tenantId: context.tenantId, userUuid: context.userUuid, companyUuid: query.data.companyUuid },
      deps,
    );
    sendData(res, 200, results.map(toPurchaseOrderResponse));
  });
}

export function updatePurchaseOrderController(deps: PurchaseDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = purchaseOrderUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const body = updatePurchaseOrderSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const result = await updatePurchaseOrder(
      { tenantId: context.tenantId, userUuid: context.userUuid, purchaseOrderUuid: params.data.purchaseOrderUuid, ...body.data },
      deps,
    );
    sendData(res, 200, toPurchaseOrderResponse(result));
  });
}

export function confirmPurchaseOrderController(deps: PurchaseDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = purchaseOrderUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const result = await confirmPurchaseOrder(
      { tenantId: context.tenantId, userUuid: context.userUuid, purchaseOrderUuid: params.data.purchaseOrderUuid },
      deps,
    );
    sendData(res, 200, toPurchaseOrderResponse(result));
  });
}

export function cancelPurchaseOrderController(deps: PurchaseDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = purchaseOrderUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const result = await cancelPurchaseOrder(
      { tenantId: context.tenantId, userUuid: context.userUuid, purchaseOrderUuid: params.data.purchaseOrderUuid },
      deps,
    );
    sendData(res, 200, toPurchaseOrderResponse(result));
  });
}
