import { Request, Response } from "express";
import { PurchaseDependencies } from "../../../business/purchase.composition";
import {
  createVendor,
  getVendor,
  listVendorsByCompany,
  qualifyVendor,
  updateVendor,
  updateVendorBanking,
  updateVendorStatus,
} from "../../../business/vendor.service";
import {
  createVendorRequestSchema,
  listVendorsQuerySchema,
  updateVendorBankingRequestSchema,
  updateVendorRequestSchema,
  updateVendorStatusRequestSchema,
  vendorUuidParamSchema,
} from "../../dto/requests/vendor.dto";
import { toVendorResponse } from "../../dto/responses/vendor.response.dto";
import { getAuthenticatedContext } from "../../support/authenticated-context";
import { handleDomainErrors } from "../../support/handle-domain-errors";
import { sendData, sendError } from "../../support/response-envelope";

export function createVendorController(deps: PurchaseDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const body = createVendorRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const vendor = await createVendor({ tenantId: context.tenantId, userUuid: context.userUuid, ...body.data }, deps);
    sendData(res, 201, toVendorResponse(vendor));
  });
}

export function getVendorController(deps: PurchaseDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = vendorUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const vendor = await getVendor(
      { tenantId: context.tenantId, userUuid: context.userUuid, vendorUuid: params.data.vendorUuid },
      deps,
    );
    sendData(res, 200, toVendorResponse(vendor));
  });
}

export function listVendorsController(deps: PurchaseDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const query = listVendorsQuerySchema.safeParse(req.query);
    if (!query.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", query.error.issues);
      return;
    }

    const vendors = await listVendorsByCompany(
      { tenantId: context.tenantId, userUuid: context.userUuid, companyUuid: query.data.companyUuid },
      deps,
    );
    sendData(res, 200, vendors.map(toVendorResponse));
  });
}

export function updateVendorController(deps: PurchaseDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = vendorUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const body = updateVendorRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const vendor = await updateVendor(
      { tenantId: context.tenantId, userUuid: context.userUuid, vendorUuid: params.data.vendorUuid, ...body.data },
      deps,
    );
    sendData(res, 200, toVendorResponse(vendor));
  });
}

export function qualifyVendorController(deps: PurchaseDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = vendorUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const vendor = await qualifyVendor(
      { tenantId: context.tenantId, userUuid: context.userUuid, vendorUuid: params.data.vendorUuid },
      deps,
    );
    sendData(res, 200, toVendorResponse(vendor));
  });
}

export function updateVendorStatusController(deps: PurchaseDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = vendorUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const body = updateVendorStatusRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const vendor = await updateVendorStatus(
      { tenantId: context.tenantId, userUuid: context.userUuid, vendorUuid: params.data.vendorUuid, ...body.data },
      deps,
    );
    sendData(res, 200, toVendorResponse(vendor));
  });
}

export function updateVendorBankingController(deps: PurchaseDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = vendorUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const body = updateVendorBankingRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const vendor = await updateVendorBanking(
      { tenantId: context.tenantId, userUuid: context.userUuid, vendorUuid: params.data.vendorUuid, ...body.data },
      deps,
    );
    sendData(res, 200, toVendorResponse(vendor));
  });
}
