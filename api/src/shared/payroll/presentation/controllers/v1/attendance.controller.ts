import { Request, Response } from "express";
import {
  createAttendance,
  getAttendance,
  listAttendancesByCompany,
  lockAttendance,
  lockAttendancePeriod,
  updateAttendance,
} from "../../../business/attendance.service";
import { PayrollDependencies } from "../../../business/payroll.composition";
import {
  attendanceUuidParamSchema,
  createAttendanceRequestSchema,
  listAttendancesQuerySchema,
  lockAttendancePeriodRequestSchema,
  updateAttendanceRequestSchema,
} from "../../dto/requests/attendance.dto";
import { toAttendanceResponse } from "../../dto/responses/attendance.response.dto";
import { getAuthenticatedContext } from "../../support/authenticated-context";
import { handleDomainErrors } from "../../support/handle-domain-errors";
import { sendData, sendError } from "../../support/response-envelope";

export function createAttendanceController(deps: PayrollDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const body = createAttendanceRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const record = await createAttendance(
      { tenantId: context.tenantId, userUuid: context.userUuid, ...body.data },
      deps,
    );
    sendData(res, 201, toAttendanceResponse(record));
  });
}

export function getAttendanceController(deps: PayrollDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = attendanceUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const record = await getAttendance(
      { tenantId: context.tenantId, userUuid: context.userUuid, attendanceUuid: params.data.attendanceUuid },
      deps,
    );
    sendData(res, 200, toAttendanceResponse(record));
  });
}

export function listAttendancesController(deps: PayrollDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const query = listAttendancesQuerySchema.safeParse(req.query);
    if (!query.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", query.error.issues);
      return;
    }

    const records = await listAttendancesByCompany(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        companyUuid: query.data.companyUuid,
        employeeUuid: query.data.employeeUuid,
        fromDate: query.data.fromDate,
        toDate: query.data.toDate,
      },
      deps,
    );
    sendData(res, 200, records.map(toAttendanceResponse));
  });
}

export function updateAttendanceController(deps: PayrollDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = attendanceUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const body = updateAttendanceRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const record = await updateAttendance(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        attendanceUuid: params.data.attendanceUuid,
        ...body.data,
      },
      deps,
    );
    sendData(res, 200, toAttendanceResponse(record));
  });
}

export function lockAttendanceController(deps: PayrollDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const params = attendanceUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }

    const record = await lockAttendance(
      { tenantId: context.tenantId, userUuid: context.userUuid, attendanceUuid: params.data.attendanceUuid },
      deps,
    );
    sendData(res, 200, toAttendanceResponse(record));
  });
}

export function lockAttendancePeriodController(deps: PayrollDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;

    const body = lockAttendancePeriodRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }

    const result = await lockAttendancePeriod(
      { tenantId: context.tenantId, userUuid: context.userUuid, ...body.data },
      deps,
    );
    sendData(res, 200, result);
  });
}
