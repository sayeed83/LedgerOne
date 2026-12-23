import { Request, Response } from "express";
import {
  cancelActivity,
  completeActivity,
  createActivity,
  getActivity,
  listActivitiesByCompany,
  updateActivity,
} from "../../../business/activity.service";
import { CrmDependencies } from "../../../business/crm.composition";
import {
  activityUuidParamSchema,
  cancelActivityRequestSchema,
  completeActivityRequestSchema,
  createActivityRequestSchema,
  listActivitiesQuerySchema,
  updateActivityRequestSchema,
} from "../../dto/requests/activity.dto";
import { toActivityResponse } from "../../dto/responses/activity.response.dto";
import { getAuthenticatedContext } from "../../support/authenticated-context";
import { handleDomainErrors } from "../../support/handle-domain-errors";
import { sendData, sendError } from "../../support/response-envelope";

export function createActivityController(deps: CrmDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const body = createActivityRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const activity = await createActivity(
      { tenantId: context.tenantId, userUuid: context.userUuid, ...body.data },
      deps,
    );
    sendData(res, 201, toActivityResponse(activity));
  });
}

export function getActivityController(deps: CrmDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = activityUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const activity = await getActivity(
      { tenantId: context.tenantId, userUuid: context.userUuid, activityUuid: params.data.activityUuid },
      deps,
    );
    sendData(res, 200, toActivityResponse(activity));
  });
}

export function listActivitiesController(deps: CrmDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const query = listActivitiesQuerySchema.safeParse(req.query);
    if (!query.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", query.error.issues);
      return;
    }

    const activities = await listActivitiesByCompany(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        companyUuid: query.data.companyUuid,
        status: query.data.status,
        leadUuid: query.data.leadUuid,
        opportunityUuid: query.data.opportunityUuid,
        crmCustomerUuid: query.data.crmCustomerUuid,
      },
      deps,
    );
    sendData(res, 200, activities.map(toActivityResponse));
  });
}

export function updateActivityController(deps: CrmDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = activityUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const body = updateActivityRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const activity = await updateActivity(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        activityUuid: params.data.activityUuid,
        ...body.data,
      },
      deps,
    );
    sendData(res, 200, toActivityResponse(activity));
  });
}

export function completeActivityController(deps: CrmDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = activityUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const body = completeActivityRequestSchema.safeParse(req.body ?? {});
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const activity = await completeActivity(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        activityUuid: params.data.activityUuid,
        ...body.data,
      },
      deps,
    );
    sendData(res, 200, toActivityResponse(activity));
  });
}

export function cancelActivityController(deps: CrmDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = activityUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const body = cancelActivityRequestSchema.safeParse(req.body ?? {});
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const activity = await cancelActivity(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        activityUuid: params.data.activityUuid,
        ...body.data,
      },
      deps,
    );
    sendData(res, 200, toActivityResponse(activity));
  });
}
