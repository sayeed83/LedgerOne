import { Request, Response } from "express";
import {
  confirmEmployee,
  createEmployee,
  getEmployee,
  linkEmployeeUser,
  listEmployeesByCompany,
  placeEmployeeOnLeave,
  returnEmployeeFromLeave,
  terminateEmployee,
  updateEmployee,
  updateEmployeeCompensation,
} from "../../../business/employee.service";
import { PayrollDependencies } from "../../../business/payroll.composition";
import {
  createEmployeeRequestSchema,
  employeeUuidParamSchema,
  linkEmployeeUserRequestSchema,
  listEmployeesQuerySchema,
  terminateEmployeeRequestSchema,
  updateEmployeeCompensationRequestSchema,
  updateEmployeeRequestSchema,
} from "../../dto/requests/employee.dto";
import { toEmployeeResponse } from "../../dto/responses/employee.response.dto";
import { getAuthenticatedContext } from "../../support/authenticated-context";
import { handleDomainErrors } from "../../support/handle-domain-errors";
import { sendData, sendError } from "../../support/response-envelope";

export function createEmployeeController(deps: PayrollDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const body = createEmployeeRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const employee = await createEmployee({ tenantId: context.tenantId, userUuid: context.userUuid, ...body.data }, deps);
    sendData(res, 201, toEmployeeResponse(employee));
  });
}

export function getEmployeeController(deps: PayrollDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = employeeUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const employee = await getEmployee(
      { tenantId: context.tenantId, userUuid: context.userUuid, employeeUuid: params.data.employeeUuid },
      deps,
    );
    sendData(res, 200, toEmployeeResponse(employee));
  });
}

export function listEmployeesController(deps: PayrollDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const query = listEmployeesQuerySchema.safeParse(req.query);
    if (!query.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", query.error.issues);
      return;
    }

    const employees = await listEmployeesByCompany(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        companyUuid: query.data.companyUuid,
        status: query.data.status,
      },
      deps,
    );
    sendData(res, 200, employees.map(toEmployeeResponse));
  });
}

export function updateEmployeeController(deps: PayrollDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = employeeUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const body = updateEmployeeRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const employee = await updateEmployee(
      { tenantId: context.tenantId, userUuid: context.userUuid, employeeUuid: params.data.employeeUuid, ...body.data },
      deps,
    );
    sendData(res, 200, toEmployeeResponse(employee));
  });
}

export function updateEmployeeCompensationController(deps: PayrollDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = employeeUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const body = updateEmployeeCompensationRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const employee = await updateEmployeeCompensation(
      { tenantId: context.tenantId, userUuid: context.userUuid, employeeUuid: params.data.employeeUuid, ...body.data },
      deps,
    );
    sendData(res, 200, toEmployeeResponse(employee));
  });
}

export function linkEmployeeUserController(deps: PayrollDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = employeeUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const body = linkEmployeeUserRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const employee = await linkEmployeeUser(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        employeeUuid: params.data.employeeUuid,
        linkedUserUuid: body.data.linkedUserUuid,
      },
      deps,
    );
    sendData(res, 200, toEmployeeResponse(employee));
  });
}

export function confirmEmployeeController(deps: PayrollDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = employeeUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const employee = await confirmEmployee(
      { tenantId: context.tenantId, userUuid: context.userUuid, employeeUuid: params.data.employeeUuid },
      deps,
    );
    sendData(res, 200, toEmployeeResponse(employee));
  });
}

export function placeEmployeeOnLeaveController(deps: PayrollDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = employeeUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const employee = await placeEmployeeOnLeave(
      { tenantId: context.tenantId, userUuid: context.userUuid, employeeUuid: params.data.employeeUuid },
      deps,
    );
    sendData(res, 200, toEmployeeResponse(employee));
  });
}

export function returnEmployeeFromLeaveController(deps: PayrollDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = employeeUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const employee = await returnEmployeeFromLeave(
      { tenantId: context.tenantId, userUuid: context.userUuid, employeeUuid: params.data.employeeUuid },
      deps,
    );
    sendData(res, 200, toEmployeeResponse(employee));
  });
}

export function terminateEmployeeController(deps: PayrollDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = employeeUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const body = terminateEmployeeRequestSchema.safeParse(req.body ?? {});
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const employee = await terminateEmployee(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        employeeUuid: params.data.employeeUuid,
        reason: body.data.reason,
      },
      deps,
    );
    sendData(res, 200, toEmployeeResponse(employee));
  });
}
