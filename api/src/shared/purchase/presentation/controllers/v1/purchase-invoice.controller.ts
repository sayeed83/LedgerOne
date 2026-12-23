import { Request, Response } from "express";
import { PurchaseDependencies } from "../../../business/purchase.composition";
import {
  createPurchaseInvoice,
  getPurchaseInvoice,
  listPurchaseInvoicesByCompany,
  matchPurchaseInvoice,
  postPurchaseInvoice,
} from "../../../business/purchase-invoice.service";
import {
  createPurchaseInvoiceSchema,
  listPurchaseInvoicesQuerySchema,
  postPurchaseInvoiceSchema,
  purchaseInvoiceUuidParamSchema,
} from "../../dto/requests/purchase-invoice.dto";
import { toPurchaseInvoiceResponse } from "../../dto/responses/purchase-invoice.response.dto";
import { getAuthenticatedContext } from "../../support/authenticated-context";
import { handleDomainErrors } from "../../support/handle-domain-errors";
import { sendData, sendError } from "../../support/response-envelope";

export function createPurchaseInvoiceController(deps: PurchaseDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const body = createPurchaseInvoiceSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const result = await createPurchaseInvoice({ tenantId: context.tenantId, userUuid: context.userUuid, ...body.data }, deps);
    sendData(res, 201, toPurchaseInvoiceResponse(result));
  });
}

export function getPurchaseInvoiceController(deps: PurchaseDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = purchaseInvoiceUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const result = await getPurchaseInvoice(
      { tenantId: context.tenantId, userUuid: context.userUuid, purchaseInvoiceUuid: params.data.purchaseInvoiceUuid },
      deps,
    );
    sendData(res, 200, toPurchaseInvoiceResponse(result));
  });
}

export function listPurchaseInvoicesController(deps: PurchaseDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const query = listPurchaseInvoicesQuerySchema.safeParse(req.query);
    if (!query.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", query.error.issues);
      return;
    }

    const results = await listPurchaseInvoicesByCompany(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        companyUuid: query.data.companyUuid,
        purchaseOrderUuid: query.data.purchaseOrderUuid,
      },
      deps,
    );
    sendData(res, 200, results.map(toPurchaseInvoiceResponse));
  });
}

export function matchPurchaseInvoiceController(deps: PurchaseDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = purchaseInvoiceUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const result = await matchPurchaseInvoice(
      { tenantId: context.tenantId, userUuid: context.userUuid, purchaseInvoiceUuid: params.data.purchaseInvoiceUuid },
      deps,
    );
    sendData(res, 200, toPurchaseInvoiceResponse(result));
  });
}

export function postPurchaseInvoiceController(deps: PurchaseDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = purchaseInvoiceUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const body = postPurchaseInvoiceSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const result = await postPurchaseInvoice(
      { tenantId: context.tenantId, userUuid: context.userUuid, purchaseInvoiceUuid: params.data.purchaseInvoiceUuid, ...body.data },
      deps,
    );
    sendData(res, 200, toPurchaseInvoiceResponse(result));
  });
}
