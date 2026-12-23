import { Request, Response } from "express";
import { createInvoice, getInvoice, listInvoicesByCompany, postInvoice } from "../../../business/invoice.service";
import { SalesDependencies } from "../../../business/sales.composition";
import {
  createInvoiceRequestSchema,
  invoiceUuidParamSchema,
  listInvoicesQuerySchema,
  postInvoiceRequestSchema,
} from "../../dto/requests/invoice.dto";
import { toInvoiceResponse } from "../../dto/responses/invoice.response.dto";
import { getAuthenticatedContext } from "../../support/authenticated-context";
import { handleDomainErrors } from "../../support/handle-domain-errors";
import { sendData, sendError } from "../../support/response-envelope";

export function createInvoiceController(deps: SalesDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const body = createInvoiceRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const invoice = await createInvoice({ tenantId: context.tenantId, userUuid: context.userUuid, ...body.data }, deps);
    sendData(res, 201, toInvoiceResponse(invoice));
  });
}

export function getInvoiceController(deps: SalesDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = invoiceUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const invoice = await getInvoice(
      { tenantId: context.tenantId, userUuid: context.userUuid, invoiceUuid: params.data.invoiceUuid },
      deps,
    );
    sendData(res, 200, toInvoiceResponse(invoice));
  });
}

export function listInvoicesController(deps: SalesDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const query = listInvoicesQuerySchema.safeParse(req.query);
    if (!query.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", query.error.issues);
      return;
    }

    const invoices = await listInvoicesByCompany(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        companyUuid: query.data.companyUuid,
        salesOrderUuid: query.data.salesOrderUuid,
      },
      deps,
    );
    sendData(res, 200, invoices.map(toInvoiceResponse));
  });
}

export function postInvoiceController(deps: SalesDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = invoiceUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const body = postInvoiceRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const invoice = await postInvoice(
      { tenantId: context.tenantId, userUuid: context.userUuid, invoiceUuid: params.data.invoiceUuid, ...body.data },
      deps,
    );
    sendData(res, 200, toInvoiceResponse(invoice));
  });
}
