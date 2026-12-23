import { Request, Response } from "express";
import {
  allocateCollection,
  createCollection,
  getArAging,
  getCollection,
  listCollectionsByCompany,
} from "../../../business/collection.service";
import { SalesDependencies } from "../../../business/sales.composition";
import {
  allocateCollectionRequestSchema,
  arAgingQuerySchema,
  collectionUuidParamSchema,
  createCollectionRequestSchema,
  listCollectionsQuerySchema,
} from "../../dto/requests/collection.dto";
import { toCollectionResponse } from "../../dto/responses/collection.response.dto";
import { getAuthenticatedContext } from "../../support/authenticated-context";
import { handleDomainErrors } from "../../support/handle-domain-errors";
import { sendData, sendError } from "../../support/response-envelope";

export function createCollectionController(deps: SalesDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const body = createCollectionRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const result = await createCollection({ tenantId: context.tenantId, userUuid: context.userUuid, ...body.data }, deps);
    sendData(res, 201, toCollectionResponse(result));
  });
}

export function getCollectionController(deps: SalesDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = collectionUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const result = await getCollection(
      { tenantId: context.tenantId, userUuid: context.userUuid, collectionUuid: params.data.collectionUuid },
      deps,
    );
    sendData(res, 200, toCollectionResponse(result));
  });
}

export function listCollectionsController(deps: SalesDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const query = listCollectionsQuerySchema.safeParse(req.query);
    if (!query.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", query.error.issues);
      return;
    }

    const results = await listCollectionsByCompany(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        companyUuid: query.data.companyUuid,
        customerUuid: query.data.customerUuid,
      },
      deps,
    );
    sendData(res, 200, results.map(toCollectionResponse));
  });
}

export function allocateCollectionController(deps: SalesDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = collectionUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const body = allocateCollectionRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const result = await allocateCollection(
      { tenantId: context.tenantId, userUuid: context.userUuid, collectionUuid: params.data.collectionUuid, ...body.data },
      deps,
    );
    sendData(res, 200, toCollectionResponse(result));
  });
}

export function getArAgingController(deps: SalesDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const query = arAgingQuerySchema.safeParse(req.query);
    if (!query.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", query.error.issues);
      return;
    }

    const report = await getArAging(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        companyUuid: query.data.companyUuid,
        asOfDate: query.data.asOfDate,
      },
      deps,
    );
    sendData(res, 200, report);
  });
}
