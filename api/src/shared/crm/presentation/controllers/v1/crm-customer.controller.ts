import { Request, Response } from "express";
import { CrmDependencies } from "../../../business/crm.composition";
import {
  assignCrmCustomerOwner,
  createCrmCustomer,
  getCrmCustomer,
  linkSalesCustomer,
  listCrmCustomersByCompany,
  updateCrmCustomer,
} from "../../../business/crm-customer.service";
import {
  assignCrmCustomerOwnerRequestSchema,
  createCrmCustomerRequestSchema,
  crmCustomerUuidParamSchema,
  linkSalesCustomerRequestSchema,
  listCrmCustomersQuerySchema,
  updateCrmCustomerRequestSchema,
} from "../../dto/requests/crm-customer.dto";
import { toCrmCustomerResponse } from "../../dto/responses/crm-customer.response.dto";
import { getAuthenticatedContext } from "../../support/authenticated-context";
import { handleDomainErrors } from "../../support/handle-domain-errors";
import { sendData, sendError } from "../../support/response-envelope";

export function createCrmCustomerController(deps: CrmDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const body = createCrmCustomerRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const customer = await createCrmCustomer(
      { tenantId: context.tenantId, userUuid: context.userUuid, ...body.data },
      deps,
    );
    sendData(res, 201, toCrmCustomerResponse(customer));
  });
}

export function getCrmCustomerController(deps: CrmDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = crmCustomerUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const customer = await getCrmCustomer(
      { tenantId: context.tenantId, userUuid: context.userUuid, crmCustomerUuid: params.data.crmCustomerUuid },
      deps,
    );
    sendData(res, 200, toCrmCustomerResponse(customer));
  });
}

export function listCrmCustomersController(deps: CrmDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const query = listCrmCustomersQuerySchema.safeParse(req.query);
    if (!query.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", query.error.issues);
      return;
    }

    const customers = await listCrmCustomersByCompany(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        companyUuid: query.data.companyUuid,
        ownerUserUuid: query.data.ownerUserUuid,
      },
      deps,
    );
    sendData(res, 200, customers.map(toCrmCustomerResponse));
  });
}

export function updateCrmCustomerController(deps: CrmDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = crmCustomerUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const body = updateCrmCustomerRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const customer = await updateCrmCustomer(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        crmCustomerUuid: params.data.crmCustomerUuid,
        ...body.data,
      },
      deps,
    );
    sendData(res, 200, toCrmCustomerResponse(customer));
  });
}

export function assignCrmCustomerOwnerController(deps: CrmDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = crmCustomerUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const body = assignCrmCustomerOwnerRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const customer = await assignCrmCustomerOwner(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        crmCustomerUuid: params.data.crmCustomerUuid,
        relationshipOwnerUserUuid: body.data.relationshipOwnerUserUuid,
      },
      deps,
    );
    sendData(res, 200, toCrmCustomerResponse(customer));
  });
}

export function linkSalesCustomerController(deps: CrmDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = crmCustomerUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const body = linkSalesCustomerRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const customer = await linkSalesCustomer(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        crmCustomerUuid: params.data.crmCustomerUuid,
        salesCustomerUuid: body.data.salesCustomerUuid,
      },
      deps,
    );
    sendData(res, 200, toCrmCustomerResponse(customer));
  });
}
