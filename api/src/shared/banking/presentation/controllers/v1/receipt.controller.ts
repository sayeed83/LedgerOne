import { Request, Response } from "express";
import { createReceipt, getReceipt, listReceiptsByCompany, postReceipt } from "../../../business/receipt.service";
import { BankingDependencies } from "../../../business/banking.composition";
import {
  createReceiptRequestSchema,
  listReceiptsQuerySchema,
  receiptUuidParamSchema,
} from "../../dto/requests/receipt.dto";
import { toReceiptResponse } from "../../dto/responses/receipt.response.dto";
import { getAuthenticatedContext } from "../../support/authenticated-context";
import { handleDomainErrors } from "../../support/handle-domain-errors";
import { sendData, sendError } from "../../support/response-envelope";

export function createReceiptController(deps: BankingDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const body = createReceiptRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const receipt = await createReceipt({ tenantId: context.tenantId, userUuid: context.userUuid, ...body.data }, deps);
    sendData(res, 201, toReceiptResponse(receipt));
  });
}

export function getReceiptController(deps: BankingDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = receiptUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const receipt = await getReceipt(
      { tenantId: context.tenantId, userUuid: context.userUuid, receiptUuid: params.data.receiptUuid },
      deps,
    );
    sendData(res, 200, toReceiptResponse(receipt));
  });
}

export function listReceiptsController(deps: BankingDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const query = listReceiptsQuerySchema.safeParse(req.query);
    if (!query.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", query.error.issues);
      return;
    }

    const receipts = await listReceiptsByCompany(
      { tenantId: context.tenantId, userUuid: context.userUuid, companyUuid: query.data.companyUuid },
      deps,
    );
    sendData(res, 200, receipts.map(toReceiptResponse));
  });
}

export function postReceiptController(deps: BankingDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = receiptUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const receipt = await postReceipt(
      { tenantId: context.tenantId, userUuid: context.userUuid, receiptUuid: params.data.receiptUuid },
      deps,
    );
    sendData(res, 200, toReceiptResponse(receipt));
  });
}
