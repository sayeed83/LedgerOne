import { Request, Response } from "express";
import {
  completeReconciliation,
  createReconciliation,
  getReconciliation,
  listReconciliationsByCompany,
  matchReconciliation,
  postReconciliationAdjustment,
} from "../../../business/bank-reconciliation.service";
import { BankingDependencies } from "../../../business/banking.composition";
import {
  createReconciliationRequestSchema,
  listReconciliationsQuerySchema,
  matchReconciliationRequestSchema,
  postReconciliationAdjustmentRequestSchema,
  reconciliationLineParamSchema,
  reconciliationUuidParamSchema,
} from "../../dto/requests/bank-reconciliation.dto";
import { toBankReconciliationResponse } from "../../dto/responses/bank-reconciliation.response.dto";
import { getAuthenticatedContext } from "../../support/authenticated-context";
import { handleDomainErrors } from "../../support/handle-domain-errors";
import { sendData, sendError } from "../../support/response-envelope";

export function createReconciliationController(deps: BankingDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const body = createReconciliationRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const rec = await createReconciliation({ tenantId: context.tenantId, userUuid: context.userUuid, ...body.data }, deps);
    sendData(res, 201, toBankReconciliationResponse(rec));
  });
}

export function getReconciliationController(deps: BankingDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = reconciliationUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const rec = await getReconciliation(
      { tenantId: context.tenantId, userUuid: context.userUuid, reconciliationUuid: params.data.reconciliationUuid },
      deps,
    );
    sendData(res, 200, toBankReconciliationResponse(rec));
  });
}

export function listReconciliationsController(deps: BankingDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const query = listReconciliationsQuerySchema.safeParse(req.query);
    if (!query.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", query.error.issues);
      return;
    }

    const recs = await listReconciliationsByCompany(
      { tenantId: context.tenantId, userUuid: context.userUuid, companyUuid: query.data.companyUuid },
      deps,
    );
    sendData(res, 200, recs.map(toBankReconciliationResponse));
  });
}

export function matchReconciliationController(deps: BankingDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = reconciliationUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const body = matchReconciliationRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const rec = await matchReconciliation(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        reconciliationUuid: params.data.reconciliationUuid,
        lines: body.data.lines,
      },
      deps,
    );
    sendData(res, 200, toBankReconciliationResponse(rec));
  });
}

export function postReconciliationAdjustmentController(deps: BankingDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = reconciliationLineParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const body = postReconciliationAdjustmentRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const rec = await postReconciliationAdjustment(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        reconciliationUuid: params.data.reconciliationUuid,
        lineUuid: params.data.lineUuid,
        counterAccountUuid: body.data.counterAccountUuid,
      },
      deps,
    );
    sendData(res, 200, toBankReconciliationResponse(rec));
  });
}

export function completeReconciliationController(deps: BankingDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = reconciliationUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const rec = await completeReconciliation(
      { tenantId: context.tenantId, userUuid: context.userUuid, reconciliationUuid: params.data.reconciliationUuid },
      deps,
    );
    sendData(res, 200, toBankReconciliationResponse(rec));
  });
}
