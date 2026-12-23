import { Request, Response } from "express";
import { CrmDependencies } from "../../../business/crm.composition";
import {
  contactLead,
  convertLead,
  createLead,
  disqualifyLead,
  getLead,
  listLeadsByCompany,
  qualifyLead,
  updateLead,
} from "../../../business/lead.service";
import {
  convertLeadRequestSchema,
  createLeadRequestSchema,
  disqualifyLeadRequestSchema,
  leadUuidParamSchema,
  listLeadsQuerySchema,
  updateLeadRequestSchema,
} from "../../dto/requests/lead.dto";
import { toLeadResponse } from "../../dto/responses/lead.response.dto";
import { getAuthenticatedContext } from "../../support/authenticated-context";
import { handleDomainErrors } from "../../support/handle-domain-errors";
import { sendData, sendError } from "../../support/response-envelope";

export function createLeadController(deps: CrmDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const body = createLeadRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const lead = await createLead({ tenantId: context.tenantId, userUuid: context.userUuid, ...body.data }, deps);
    sendData(res, 201, toLeadResponse(lead));
  });
}

export function getLeadController(deps: CrmDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = leadUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const lead = await getLead(
      { tenantId: context.tenantId, userUuid: context.userUuid, leadUuid: params.data.leadUuid },
      deps,
    );
    sendData(res, 200, toLeadResponse(lead));
  });
}

export function listLeadsController(deps: CrmDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const query = listLeadsQuerySchema.safeParse(req.query);
    if (!query.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", query.error.issues);
      return;
    }

    const leads = await listLeadsByCompany(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        companyUuid: query.data.companyUuid,
        status: query.data.status,
      },
      deps,
    );
    sendData(res, 200, leads.map(toLeadResponse));
  });
}

export function updateLeadController(deps: CrmDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = leadUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const body = updateLeadRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const lead = await updateLead(
      { tenantId: context.tenantId, userUuid: context.userUuid, leadUuid: params.data.leadUuid, ...body.data },
      deps,
    );
    sendData(res, 200, toLeadResponse(lead));
  });
}

export function contactLeadController(deps: CrmDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = leadUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const lead = await contactLead(
      { tenantId: context.tenantId, userUuid: context.userUuid, leadUuid: params.data.leadUuid },
      deps,
    );
    sendData(res, 200, toLeadResponse(lead));
  });
}

export function qualifyLeadController(deps: CrmDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = leadUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const lead = await qualifyLead(
      { tenantId: context.tenantId, userUuid: context.userUuid, leadUuid: params.data.leadUuid },
      deps,
    );
    sendData(res, 200, toLeadResponse(lead));
  });
}

export function disqualifyLeadController(deps: CrmDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = leadUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const body = disqualifyLeadRequestSchema.safeParse(req.body ?? {});
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const lead = await disqualifyLead(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        leadUuid: params.data.leadUuid,
        reason: body.data.reason,
      },
      deps,
    );
    sendData(res, 200, toLeadResponse(lead));
  });
}

export function convertLeadController(deps: CrmDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = leadUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const body = convertLeadRequestSchema.safeParse(req.body ?? {});
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const lead = await convertLead(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        leadUuid: params.data.leadUuid,
        opportunityUuid: body.data.opportunityUuid,
      },
      deps,
    );
    sendData(res, 200, toLeadResponse(lead));
  });
}
