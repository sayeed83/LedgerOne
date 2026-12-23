import { Request, Response } from "express";
import { CrmDependencies } from "../../../business/crm.composition";
import {
  createOpportunity,
  createOpportunityFromLead,
  getOpportunity,
  listOpportunitiesByCompany,
  loseOpportunity,
  updateOpportunity,
  updateOpportunityStage,
  winOpportunity,
} from "../../../business/opportunity.service";
import {
  createOpportunityFromLeadRequestSchema,
  createOpportunityRequestSchema,
  listOpportunitiesQuerySchema,
  loseOpportunityRequestSchema,
  opportunityUuidParamSchema,
  updateOpportunityRequestSchema,
  updateOpportunityStageRequestSchema,
  winOpportunityRequestSchema,
} from "../../dto/requests/opportunity.dto";
import { toOpportunityResponse } from "../../dto/responses/opportunity.response.dto";
import { getAuthenticatedContext } from "../../support/authenticated-context";
import { handleDomainErrors } from "../../support/handle-domain-errors";
import { sendData, sendError } from "../../support/response-envelope";

export function createOpportunityController(deps: CrmDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const body = createOpportunityRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const opp = await createOpportunity({ tenantId: context.tenantId, userUuid: context.userUuid, ...body.data }, deps);
    sendData(res, 201, toOpportunityResponse(opp));
  });
}

export function createOpportunityFromLeadController(deps: CrmDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const body = createOpportunityFromLeadRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const opp = await createOpportunityFromLead(
      { tenantId: context.tenantId, userUuid: context.userUuid, ...body.data },
      deps,
    );
    sendData(res, 201, toOpportunityResponse(opp));
  });
}

export function getOpportunityController(deps: CrmDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = opportunityUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const opp = await getOpportunity(
      { tenantId: context.tenantId, userUuid: context.userUuid, opportunityUuid: params.data.opportunityUuid },
      deps,
    );
    sendData(res, 200, toOpportunityResponse(opp));
  });
}

export function listOpportunitiesController(deps: CrmDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const query = listOpportunitiesQuerySchema.safeParse(req.query);
    if (!query.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", query.error.issues);
      return;
    }

    const opps = await listOpportunitiesByCompany(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        companyUuid: query.data.companyUuid,
        stage: query.data.stage,
      },
      deps,
    );
    sendData(res, 200, opps.map(toOpportunityResponse));
  });
}

export function updateOpportunityController(deps: CrmDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = opportunityUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const body = updateOpportunityRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const opp = await updateOpportunity(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        opportunityUuid: params.data.opportunityUuid,
        ...body.data,
      },
      deps,
    );
    sendData(res, 200, toOpportunityResponse(opp));
  });
}

export function updateOpportunityStageController(deps: CrmDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = opportunityUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const body = updateOpportunityStageRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const opp = await updateOpportunityStage(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        opportunityUuid: params.data.opportunityUuid,
        stage: body.data.stage,
      },
      deps,
    );
    sendData(res, 200, toOpportunityResponse(opp));
  });
}

export function winOpportunityController(deps: CrmDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = opportunityUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const body = winOpportunityRequestSchema.safeParse(req.body ?? {});
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const opp = await winOpportunity(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        opportunityUuid: params.data.opportunityUuid,
        ...body.data,
      },
      deps,
    );
    sendData(res, 200, toOpportunityResponse(opp));
  });
}

export function loseOpportunityController(deps: CrmDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = opportunityUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const body = loseOpportunityRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const opp = await loseOpportunity(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        opportunityUuid: params.data.opportunityUuid,
        ...body.data,
      },
      deps,
    );
    sendData(res, 200, toOpportunityResponse(opp));
  });
}
