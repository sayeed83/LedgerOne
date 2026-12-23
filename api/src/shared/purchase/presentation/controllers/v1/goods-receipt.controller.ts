import { Request, Response } from "express";
import { PurchaseDependencies } from "../../../business/purchase.composition";
import {
  acceptGoodsReceipt,
  createGoodsReceipt,
  getGoodsReceipt,
  inspectGoodsReceipt,
  listGoodsReceiptsByCompany,
} from "../../../business/goods-receipt.service";
import {
  createGoodsReceiptSchema,
  goodsReceiptUuidParamSchema,
  inspectGoodsReceiptSchema,
  listGoodsReceiptsQuerySchema,
} from "../../dto/requests/goods-receipt.dto";
import { toGoodsReceiptResponse } from "../../dto/responses/goods-receipt.response.dto";
import { getAuthenticatedContext } from "../../support/authenticated-context";
import { handleDomainErrors } from "../../support/handle-domain-errors";
import { sendData, sendError } from "../../support/response-envelope";

export function createGoodsReceiptController(deps: PurchaseDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const body = createGoodsReceiptSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const result = await createGoodsReceipt({ tenantId: context.tenantId, userUuid: context.userUuid, ...body.data }, deps);
    sendData(res, 201, toGoodsReceiptResponse(result));
  });
}

export function getGoodsReceiptController(deps: PurchaseDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = goodsReceiptUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const result = await getGoodsReceipt(
      { tenantId: context.tenantId, userUuid: context.userUuid, goodsReceiptUuid: params.data.goodsReceiptUuid },
      deps,
    );
    sendData(res, 200, toGoodsReceiptResponse(result));
  });
}

export function listGoodsReceiptsController(deps: PurchaseDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const query = listGoodsReceiptsQuerySchema.safeParse(req.query);
    if (!query.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", query.error.issues);
      return;
    }

    const results = await listGoodsReceiptsByCompany(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        companyUuid: query.data.companyUuid,
        purchaseOrderUuid: query.data.purchaseOrderUuid,
      },
      deps,
    );
    sendData(res, 200, results.map(toGoodsReceiptResponse));
  });
}

export function inspectGoodsReceiptController(deps: PurchaseDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = goodsReceiptUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const body = inspectGoodsReceiptSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const result = await inspectGoodsReceipt(
      { tenantId: context.tenantId, userUuid: context.userUuid, goodsReceiptUuid: params.data.goodsReceiptUuid, ...body.data },
      deps,
    );
    sendData(res, 200, toGoodsReceiptResponse(result));
  });
}

export function acceptGoodsReceiptController(deps: PurchaseDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = goodsReceiptUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const result = await acceptGoodsReceipt(
      { tenantId: context.tenantId, userUuid: context.userUuid, goodsReceiptUuid: params.data.goodsReceiptUuid },
      deps,
    );
    sendData(res, 200, toGoodsReceiptResponse(result));
  });
}
