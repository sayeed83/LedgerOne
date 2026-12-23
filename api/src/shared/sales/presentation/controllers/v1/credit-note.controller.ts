import { Request, Response } from "express";
import {
  applyCreditNote,
  createCreditNote,
  getCreditNote,
  listCreditNotesByCompany,
  postCreditNote,
} from "../../../business/credit-note.service";
import { SalesDependencies } from "../../../business/sales.composition";
import {
  createCreditNoteRequestSchema,
  creditNoteUuidParamSchema,
  listCreditNotesQuerySchema,
  postCreditNoteRequestSchema,
} from "../../dto/requests/credit-note.dto";
import { toCreditNoteResponse } from "../../dto/responses/credit-note.response.dto";
import { getAuthenticatedContext } from "../../support/authenticated-context";
import { handleDomainErrors } from "../../support/handle-domain-errors";
import { sendData, sendError } from "../../support/response-envelope";

export function createCreditNoteController(deps: SalesDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const body = createCreditNoteRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const creditNote = await createCreditNote({ tenantId: context.tenantId, userUuid: context.userUuid, ...body.data }, deps);
    sendData(res, 201, toCreditNoteResponse(creditNote));
  });
}

export function getCreditNoteController(deps: SalesDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = creditNoteUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const creditNote = await getCreditNote(
      { tenantId: context.tenantId, userUuid: context.userUuid, creditNoteUuid: params.data.creditNoteUuid },
      deps,
    );
    sendData(res, 200, toCreditNoteResponse(creditNote));
  });
}

export function listCreditNotesController(deps: SalesDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const query = listCreditNotesQuerySchema.safeParse(req.query);
    if (!query.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", query.error.issues);
      return;
    }

    const creditNotes = await listCreditNotesByCompany(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        companyUuid: query.data.companyUuid,
        invoiceUuid: query.data.invoiceUuid,
      },
      deps,
    );
    sendData(res, 200, creditNotes.map(toCreditNoteResponse));
  });
}

export function postCreditNoteController(deps: SalesDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = creditNoteUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const body = postCreditNoteRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const creditNote = await postCreditNote(
      { tenantId: context.tenantId, userUuid: context.userUuid, creditNoteUuid: params.data.creditNoteUuid, ...body.data },
      deps,
    );
    sendData(res, 200, toCreditNoteResponse(creditNote));
  });
}

export function applyCreditNoteController(deps: SalesDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = creditNoteUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const creditNote = await applyCreditNote(
      { tenantId: context.tenantId, userUuid: context.userUuid, creditNoteUuid: params.data.creditNoteUuid },
      deps,
    );
    sendData(res, 200, toCreditNoteResponse(creditNote));
  });
}
