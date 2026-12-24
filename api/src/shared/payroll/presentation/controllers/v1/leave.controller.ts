import { Request, Response } from "express";
import {
  approveLeaveRequest,
  createLeaveRequest,
  getLeaveRequest,
  listLeaveBalancesByCompany,
  listLeaveRequestsByCompany,
  markLeaveTaken,
  rejectLeaveRequest,
  setLeaveBalance,
} from "../../../business/leave.service";
import { PayrollDependencies } from "../../../business/payroll.composition";
import {
  createLeaveRequestSchema,
  leaveRequestUuidParamSchema,
  listLeaveBalancesQuerySchema,
  listLeaveRequestsQuerySchema,
  rejectLeaveRequestSchema,
  setLeaveBalanceRequestSchema,
} from "../../dto/requests/leave.dto";
import { toLeaveBalanceResponse, toLeaveRequestResponse } from "../../dto/responses/leave.response.dto";
import { getAuthenticatedContext } from "../../support/authenticated-context";
import { handleDomainErrors } from "../../support/handle-domain-errors";
import { sendData, sendError } from "../../support/response-envelope";

export function setLeaveBalanceController(deps: PayrollDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;
    const body = setLeaveBalanceRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }
    const balance = await setLeaveBalance(
      { tenantId: context.tenantId, userUuid: context.userUuid, ...body.data },
      deps,
    );
    sendData(res, 200, toLeaveBalanceResponse(balance));
  });
}

export function listLeaveBalancesController(deps: PayrollDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;
    const query = listLeaveBalancesQuerySchema.safeParse(req.query);
    if (!query.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", query.error.issues);
      return;
    }
    const balances = await listLeaveBalancesByCompany(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        companyUuid: query.data.companyUuid,
        year: query.data.year,
        employeeUuid: query.data.employeeUuid,
      },
      deps,
    );
    sendData(res, 200, balances.map(toLeaveBalanceResponse));
  });
}

export function createLeaveRequestController(deps: PayrollDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;
    const body = createLeaveRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }
    const leave = await createLeaveRequest(
      { tenantId: context.tenantId, userUuid: context.userUuid, ...body.data },
      deps,
    );
    sendData(res, 201, toLeaveRequestResponse(leave));
  });
}

export function getLeaveRequestController(deps: PayrollDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;
    const params = leaveRequestUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }
    const leave = await getLeaveRequest(
      { tenantId: context.tenantId, userUuid: context.userUuid, leaveRequestUuid: params.data.leaveRequestUuid },
      deps,
    );
    sendData(res, 200, toLeaveRequestResponse(leave));
  });
}

export function listLeaveRequestsController(deps: PayrollDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;
    const query = listLeaveRequestsQuerySchema.safeParse(req.query);
    if (!query.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", query.error.issues);
      return;
    }
    const requests = await listLeaveRequestsByCompany(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        companyUuid: query.data.companyUuid,
        employeeUuid: query.data.employeeUuid,
        status: query.data.status,
      },
      deps,
    );
    sendData(res, 200, requests.map(toLeaveRequestResponse));
  });
}

export function approveLeaveRequestController(deps: PayrollDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;
    const params = leaveRequestUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }
    const leave = await approveLeaveRequest(
      { tenantId: context.tenantId, userUuid: context.userUuid, leaveRequestUuid: params.data.leaveRequestUuid },
      deps,
    );
    sendData(res, 200, toLeaveRequestResponse(leave));
  });
}

export function rejectLeaveRequestController(deps: PayrollDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;
    const params = leaveRequestUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }
    const body = rejectLeaveRequestSchema.safeParse(req.body ?? {});
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }
    const leave = await rejectLeaveRequest(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        leaveRequestUuid: params.data.leaveRequestUuid,
        rejectionReason: body.data.rejectionReason,
      },
      deps,
    );
    sendData(res, 200, toLeaveRequestResponse(leave));
  });
}

export function markLeaveTakenController(deps: PayrollDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;
    const params = leaveRequestUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }
    const leave = await markLeaveTaken(
      { tenantId: context.tenantId, userUuid: context.userUuid, leaveRequestUuid: params.data.leaveRequestUuid },
      deps,
    );
    sendData(res, 200, toLeaveRequestResponse(leave));
  });
}
