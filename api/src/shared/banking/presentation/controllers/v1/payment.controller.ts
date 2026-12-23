import { Request, Response } from "express";
import {
  approvePayment,
  createPayment,
  getPayment,
  listPaymentsByCompany,
  postPayment,
  rejectPayment,
  submitPayment,
} from "../../../business/payment.service";
import { BankingDependencies } from "../../../business/banking.composition";
import {
  createPaymentRequestSchema,
  listPaymentsQuerySchema,
  paymentUuidParamSchema,
  rejectPaymentRequestSchema,
} from "../../dto/requests/payment.dto";
import { toPaymentResponse } from "../../dto/responses/payment.response.dto";
import { getAuthenticatedContext } from "../../support/authenticated-context";
import { handleDomainErrors } from "../../support/handle-domain-errors";
import { sendData, sendError } from "../../support/response-envelope";

export function createPaymentController(deps: BankingDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const body = createPaymentRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const payment = await createPayment({ tenantId: context.tenantId, userUuid: context.userUuid, ...body.data }, deps);
    sendData(res, 201, toPaymentResponse(payment));
  });
}

export function getPaymentController(deps: BankingDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = paymentUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const payment = await getPayment(
      { tenantId: context.tenantId, userUuid: context.userUuid, paymentUuid: params.data.paymentUuid },
      deps,
    );
    sendData(res, 200, toPaymentResponse(payment));
  });
}

export function listPaymentsController(deps: BankingDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const query = listPaymentsQuerySchema.safeParse(req.query);
    if (!query.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", query.error.issues);
      return;
    }

    const payments = await listPaymentsByCompany(
      { tenantId: context.tenantId, userUuid: context.userUuid, companyUuid: query.data.companyUuid },
      deps,
    );
    sendData(res, 200, payments.map(toPaymentResponse));
  });
}

export function submitPaymentController(deps: BankingDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = paymentUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const payment = await submitPayment(
      { tenantId: context.tenantId, userUuid: context.userUuid, paymentUuid: params.data.paymentUuid },
      deps,
    );
    sendData(res, 200, toPaymentResponse(payment));
  });
}

export function approvePaymentController(deps: BankingDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = paymentUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const payment = await approvePayment(
      { tenantId: context.tenantId, userUuid: context.userUuid, paymentUuid: params.data.paymentUuid },
      deps,
    );
    sendData(res, 200, toPaymentResponse(payment));
  });
}

export function rejectPaymentController(deps: BankingDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = paymentUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const body = rejectPaymentRequestSchema.safeParse(req.body ?? {});
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const payment = await rejectPayment(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        paymentUuid: params.data.paymentUuid,
        rejectionReason: body.data.rejectionReason,
      },
      deps,
    );
    sendData(res, 200, toPaymentResponse(payment));
  });
}

export function postPaymentController(deps: BankingDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = paymentUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const payment = await postPayment(
      { tenantId: context.tenantId, userUuid: context.userUuid, paymentUuid: params.data.paymentUuid },
      deps,
    );
    sendData(res, 200, toPaymentResponse(payment));
  });
}
