import { Request, Response } from "express";
import {
  approveSalesReturn,
  completeSalesReturn,
  createSalesReturn,
  getSalesReturn,
  inspectSalesReturn,
  listSalesReturnsByCompany,
  receiveSalesReturn,
} from "../../../business/sales-return.service";
import { SalesDependencies } from "../../../business/sales.composition";
import {
  completeSalesReturnRequestSchema,
  createSalesReturnRequestSchema,
  inspectSalesReturnRequestSchema,
  listSalesReturnsQuerySchema,
  salesReturnUuidParamSchema,
} from "../../dto/requests/sales-return.dto";
import { toSalesReturnResponse } from "../../dto/responses/sales-return.response.dto";
import { getAuthenticatedContext } from "../../support/authenticated-context";
import { handleDomainErrors } from "../../support/handle-domain-errors";
import { sendData, sendError } from "../../support/response-envelope";

export function createSalesReturnController(deps: SalesDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const body = createSalesReturnRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const result = await createSalesReturn({ tenantId: context.tenantId, userUuid: context.userUuid, ...body.data }, deps);
    sendData(res, 201, toSalesReturnResponse(result));
  });
}

export function getSalesReturnController(deps: SalesDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = salesReturnUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const result = await getSalesReturn(
      { tenantId: context.tenantId, userUuid: context.userUuid, salesReturnUuid: params.data.salesReturnUuid },
      deps,
    );
    sendData(res, 200, toSalesReturnResponse(result));
  });
}

export function listSalesReturnsController(deps: SalesDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const query = listSalesReturnsQuerySchema.safeParse(req.query);
    if (!query.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", query.error.issues);
      return;
    }

    const results = await listSalesReturnsByCompany(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        companyUuid: query.data.companyUuid,
        invoiceUuid: query.data.invoiceUuid,
      },
      deps,
    );
    sendData(res, 200, results.map(toSalesReturnResponse));
  });
}

export function approveSalesReturnController(deps: SalesDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = salesReturnUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const result = await approveSalesReturn(
      { tenantId: context.tenantId, userUuid: context.userUuid, salesReturnUuid: params.data.salesReturnUuid },
      deps,
    );
    sendData(res, 200, toSalesReturnResponse(result));
  });
}

export function receiveSalesReturnController(deps: SalesDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = salesReturnUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const result = await receiveSalesReturn(
      { tenantId: context.tenantId, userUuid: context.userUuid, salesReturnUuid: params.data.salesReturnUuid },
      deps,
    );
    sendData(res, 200, toSalesReturnResponse(result));
  });
}

export function inspectSalesReturnController(deps: SalesDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = salesReturnUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const body = inspectSalesReturnRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const result = await inspectSalesReturn(
      { tenantId: context.tenantId, userUuid: context.userUuid, salesReturnUuid: params.data.salesReturnUuid, ...body.data },
      deps,
    );
    sendData(res, 200, toSalesReturnResponse(result));
  });
}

export function completeSalesReturnController(deps: SalesDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = salesReturnUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const body = completeSalesReturnRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const result = await completeSalesReturn(
      { tenantId: context.tenantId, userUuid: context.userUuid, salesReturnUuid: params.data.salesReturnUuid, ...body.data },
      deps,
    );
    sendData(res, 200, toSalesReturnResponse(result));
  });
}
