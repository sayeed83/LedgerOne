import { Request, Response } from "express";
import {
  completePurchaseReturn,
  createPurchaseReturn,
  getPurchaseReturn,
  listPurchaseReturnsByCompany,
  shipPurchaseReturn,
} from "../../../business/purchase-return.service";
import { PurchaseDependencies } from "../../../business/purchase.composition";
import {
  completePurchaseReturnRequestSchema,
  createPurchaseReturnRequestSchema,
  listPurchaseReturnsQuerySchema,
  purchaseReturnUuidParamSchema,
} from "../../dto/requests/purchase-return.dto";
import { toPurchaseReturnResponse } from "../../dto/responses/purchase-return.response.dto";
import { getAuthenticatedContext } from "../../support/authenticated-context";
import { handleDomainErrors } from "../../support/handle-domain-errors";
import { sendData, sendError } from "../../support/response-envelope";

export function createPurchaseReturnController(deps: PurchaseDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const body = createPurchaseReturnRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const purchaseReturn = await createPurchaseReturn(
      { tenantId: context.tenantId, userUuid: context.userUuid, ...body.data },
      deps,
    );
    sendData(res, 201, toPurchaseReturnResponse(purchaseReturn));
  });
}

export function getPurchaseReturnController(deps: PurchaseDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = purchaseReturnUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const purchaseReturn = await getPurchaseReturn(
      { tenantId: context.tenantId, userUuid: context.userUuid, purchaseReturnUuid: params.data.purchaseReturnUuid },
      deps,
    );
    sendData(res, 200, toPurchaseReturnResponse(purchaseReturn));
  });
}

export function listPurchaseReturnsController(deps: PurchaseDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const query = listPurchaseReturnsQuerySchema.safeParse(req.query);
    if (!query.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", query.error.issues);
      return;
    }

    const purchaseReturns = await listPurchaseReturnsByCompany(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        companyUuid: query.data.companyUuid,
        goodsReceiptUuid: query.data.goodsReceiptUuid,
      },
      deps,
    );
    sendData(res, 200, purchaseReturns.map(toPurchaseReturnResponse));
  });
}

export function shipPurchaseReturnController(deps: PurchaseDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = purchaseReturnUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const purchaseReturn = await shipPurchaseReturn(
      { tenantId: context.tenantId, userUuid: context.userUuid, purchaseReturnUuid: params.data.purchaseReturnUuid },
      deps,
    );
    sendData(res, 200, toPurchaseReturnResponse(purchaseReturn));
  });
}

export function completePurchaseReturnController(deps: PurchaseDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = purchaseReturnUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const body = completePurchaseReturnRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const purchaseReturn = await completePurchaseReturn(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        purchaseReturnUuid: params.data.purchaseReturnUuid,
        ...body.data,
      },
      deps,
    );
    sendData(res, 200, toPurchaseReturnResponse(purchaseReturn));
  });
}
