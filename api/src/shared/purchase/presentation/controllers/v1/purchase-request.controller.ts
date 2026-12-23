import { Request, Response } from "express";
import { PurchaseDependencies } from "../../../business/purchase.composition";
import {
  approvePurchaseRequest,
  createPurchaseRequest,
  getPurchaseRequest,
  listPurchaseRequestsByCompany,
  rejectPurchaseRequest,
  submitPurchaseRequest,
  updatePurchaseRequest,
} from "../../../business/purchase-request.service";
import {
  createPurchaseRequestSchema,
  listPurchaseRequestsQuerySchema,
  purchaseRequestUuidParamSchema,
  rejectPurchaseRequestSchema,
  updatePurchaseRequestSchema,
} from "../../dto/requests/purchase-request.dto";
import { toPurchaseRequestResponse } from "../../dto/responses/purchase-request.response.dto";
import { getAuthenticatedContext } from "../../support/authenticated-context";
import { handleDomainErrors } from "../../support/handle-domain-errors";
import { sendData, sendError } from "../../support/response-envelope";

export function createPurchaseRequestController(deps: PurchaseDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const body = createPurchaseRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const result = await createPurchaseRequest({ tenantId: context.tenantId, userUuid: context.userUuid, ...body.data }, deps);
    sendData(res, 201, toPurchaseRequestResponse(result));
  });
}

export function getPurchaseRequestController(deps: PurchaseDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = purchaseRequestUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const result = await getPurchaseRequest(
      { tenantId: context.tenantId, userUuid: context.userUuid, purchaseRequestUuid: params.data.purchaseRequestUuid },
      deps,
    );
    sendData(res, 200, toPurchaseRequestResponse(result));
  });
}

export function listPurchaseRequestsController(deps: PurchaseDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const query = listPurchaseRequestsQuerySchema.safeParse(req.query);
    if (!query.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", query.error.issues);
      return;
    }

    const results = await listPurchaseRequestsByCompany(
      { tenantId: context.tenantId, userUuid: context.userUuid, companyUuid: query.data.companyUuid },
      deps,
    );
    sendData(res, 200, results.map(toPurchaseRequestResponse));
  });
}

export function updatePurchaseRequestController(deps: PurchaseDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = purchaseRequestUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const body = updatePurchaseRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const result = await updatePurchaseRequest(
      { tenantId: context.tenantId, userUuid: context.userUuid, purchaseRequestUuid: params.data.purchaseRequestUuid, ...body.data },
      deps,
    );
    sendData(res, 200, toPurchaseRequestResponse(result));
  });
}

export function submitPurchaseRequestController(deps: PurchaseDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = purchaseRequestUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const result = await submitPurchaseRequest(
      { tenantId: context.tenantId, userUuid: context.userUuid, purchaseRequestUuid: params.data.purchaseRequestUuid },
      deps,
    );
    sendData(res, 200, toPurchaseRequestResponse(result));
  });
}

export function approvePurchaseRequestController(deps: PurchaseDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = purchaseRequestUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const result = await approvePurchaseRequest(
      { tenantId: context.tenantId, userUuid: context.userUuid, purchaseRequestUuid: params.data.purchaseRequestUuid },
      deps,
    );
    sendData(res, 200, toPurchaseRequestResponse(result));
  });
}

export function rejectPurchaseRequestController(deps: PurchaseDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = purchaseRequestUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const body = rejectPurchaseRequestSchema.safeParse(req.body ?? {});
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const result = await rejectPurchaseRequest(
      { tenantId: context.tenantId, userUuid: context.userUuid, purchaseRequestUuid: params.data.purchaseRequestUuid, ...body.data },
      deps,
    );
    sendData(res, 200, toPurchaseRequestResponse(result));
  });
}
