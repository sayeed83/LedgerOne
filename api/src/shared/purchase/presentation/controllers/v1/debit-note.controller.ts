import { Request, Response } from "express";
import {
  applyDebitNote,
  createDebitNote,
  getDebitNote,
  listDebitNotesByCompany,
  postDebitNote,
} from "../../../business/debit-note.service";
import { PurchaseDependencies } from "../../../business/purchase.composition";
import {
  createDebitNoteRequestSchema,
  debitNoteUuidParamSchema,
  listDebitNotesQuerySchema,
  postDebitNoteRequestSchema,
} from "../../dto/requests/debit-note.dto";
import { toDebitNoteResponse } from "../../dto/responses/debit-note.response.dto";
import { getAuthenticatedContext } from "../../support/authenticated-context";
import { handleDomainErrors } from "../../support/handle-domain-errors";
import { sendData, sendError } from "../../support/response-envelope";

export function createDebitNoteController(deps: PurchaseDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const body = createDebitNoteRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const debitNote = await createDebitNote({ tenantId: context.tenantId, userUuid: context.userUuid, ...body.data }, deps);
    sendData(res, 201, toDebitNoteResponse(debitNote));
  });
}

export function getDebitNoteController(deps: PurchaseDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = debitNoteUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const debitNote = await getDebitNote(
      { tenantId: context.tenantId, userUuid: context.userUuid, debitNoteUuid: params.data.debitNoteUuid },
      deps,
    );
    sendData(res, 200, toDebitNoteResponse(debitNote));
  });
}

export function listDebitNotesController(deps: PurchaseDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const query = listDebitNotesQuerySchema.safeParse(req.query);
    if (!query.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", query.error.issues);
      return;
    }

    const debitNotes = await listDebitNotesByCompany(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        companyUuid: query.data.companyUuid,
        purchaseInvoiceUuid: query.data.purchaseInvoiceUuid,
      },
      deps,
    );
    sendData(res, 200, debitNotes.map(toDebitNoteResponse));
  });
}

export function postDebitNoteController(deps: PurchaseDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = debitNoteUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const body = postDebitNoteRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const debitNote = await postDebitNote(
      { tenantId: context.tenantId, userUuid: context.userUuid, debitNoteUuid: params.data.debitNoteUuid, ...body.data },
      deps,
    );
    sendData(res, 200, toDebitNoteResponse(debitNote));
  });
}

export function applyDebitNoteController(deps: PurchaseDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = debitNoteUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const debitNote = await applyDebitNote(
      { tenantId: context.tenantId, userUuid: context.userUuid, debitNoteUuid: params.data.debitNoteUuid },
      deps,
    );
    sendData(res, 200, toDebitNoteResponse(debitNote));
  });
}
