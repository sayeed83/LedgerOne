import { Request, Response } from "express";
import {
  bounceCheque,
  cancelCheque,
  clearCheque,
  createCheque,
  getCheque,
  listChequesByCompany,
} from "../../../business/cheque.service";
import { BankingDependencies } from "../../../business/banking.composition";
import {
  chequeReasonRequestSchema,
  chequeUuidParamSchema,
  createChequeRequestSchema,
  listChequesQuerySchema,
} from "../../dto/requests/cheque.dto";
import { toChequeResponse } from "../../dto/responses/cheque.response.dto";
import { getAuthenticatedContext } from "../../support/authenticated-context";
import { handleDomainErrors } from "../../support/handle-domain-errors";
import { sendData, sendError } from "../../support/response-envelope";

export function createChequeController(deps: BankingDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const body = createChequeRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const cheque = await createCheque({ tenantId: context.tenantId, userUuid: context.userUuid, ...body.data }, deps);
    sendData(res, 201, toChequeResponse(cheque));
  });
}

export function getChequeController(deps: BankingDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = chequeUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const cheque = await getCheque(
      { tenantId: context.tenantId, userUuid: context.userUuid, chequeUuid: params.data.chequeUuid },
      deps,
    );
    sendData(res, 200, toChequeResponse(cheque));
  });
}

export function listChequesController(deps: BankingDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const query = listChequesQuerySchema.safeParse(req.query);
    if (!query.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", query.error.issues);
      return;
    }

    const cheques = await listChequesByCompany(
      { tenantId: context.tenantId, userUuid: context.userUuid, companyUuid: query.data.companyUuid },
      deps,
    );
    sendData(res, 200, cheques.map(toChequeResponse));
  });
}

export function clearChequeController(deps: BankingDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = chequeUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const cheque = await clearCheque(
      { tenantId: context.tenantId, userUuid: context.userUuid, chequeUuid: params.data.chequeUuid },
      deps,
    );
    sendData(res, 200, toChequeResponse(cheque));
  });
}

export function bounceChequeController(deps: BankingDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = chequeUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const body = chequeReasonRequestSchema.safeParse(req.body ?? {});
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const cheque = await bounceCheque(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        chequeUuid: params.data.chequeUuid,
        reason: body.data.reason,
      },
      deps,
    );
    sendData(res, 200, toChequeResponse(cheque));
  });
}

export function cancelChequeController(deps: BankingDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = chequeUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const body = chequeReasonRequestSchema.safeParse(req.body ?? {});
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const cheque = await cancelCheque(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        chequeUuid: params.data.chequeUuid,
        reason: body.data.reason,
      },
      deps,
    );
    sendData(res, 200, toChequeResponse(cheque));
  });
}
