import { Request, Response } from "express";
import { PayrollDependencies } from "../../../business/payroll.composition";
import {
  approvePayrollRun,
  calculatePayrollRun,
  createPayrollRun,
  disbursePayrollRun,
  getPayrollRun,
  getPayslip,
  listPayrollRunsByCompany,
  listPayslipsByCompany,
  postPayrollRun,
  reviewPayrollRun,
} from "../../../business/payroll-run.service";
import {
  createSalaryStructure,
  listSalaryStructuresByCompany,
} from "../../../business/salary.service";
import {
  createPayrollRunRequestSchema,
  createSalaryStructureRequestSchema,
  listPayrollRunsQuerySchema,
  listPayslipsQuerySchema,
  listSalaryStructuresQuerySchema,
  payrollRunUuidParamSchema,
  payslipUuidParamSchema,
  postPayrollRunRequestSchema,
} from "../../dto/requests/payroll-run.dto";
import {
  toPayrollRunResponse,
  toPayslipResponse,
  toSalaryStructureResponse,
} from "../../dto/responses/payroll-run.response.dto";
import { getAuthenticatedContext } from "../../support/authenticated-context";
import { handleDomainErrors } from "../../support/handle-domain-errors";
import { sendData, sendError } from "../../support/response-envelope";

export function createSalaryStructureController(deps: PayrollDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;
    const body = createSalaryStructureRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }
    const created = await createSalaryStructure(
      { tenantId: context.tenantId, userUuid: context.userUuid, ...body.data },
      deps,
    );
    sendData(res, 201, toSalaryStructureResponse(created));
  });
}

export function listSalaryStructuresController(deps: PayrollDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;
    const query = listSalaryStructuresQuerySchema.safeParse(req.query);
    if (!query.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", query.error.issues);
      return;
    }
    const list = await listSalaryStructuresByCompany(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        companyUuid: query.data.companyUuid,
        employeeUuid: query.data.employeeUuid,
      },
      deps,
    );
    sendData(res, 200, list.map(toSalaryStructureResponse));
  });
}

export function createPayrollRunController(deps: PayrollDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;
    const body = createPayrollRunRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }
    const run = await createPayrollRun(
      { tenantId: context.tenantId, userUuid: context.userUuid, ...body.data },
      deps,
    );
    sendData(res, 201, toPayrollRunResponse(run));
  });
}

export function getPayrollRunController(deps: PayrollDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;
    const params = payrollRunUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }
    const run = await getPayrollRun(
      { tenantId: context.tenantId, userUuid: context.userUuid, payrollRunUuid: params.data.payrollRunUuid },
      deps,
    );
    sendData(res, 200, toPayrollRunResponse(run));
  });
}

export function listPayrollRunsController(deps: PayrollDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;
    const query = listPayrollRunsQuerySchema.safeParse(req.query);
    if (!query.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", query.error.issues);
      return;
    }
    const runs = await listPayrollRunsByCompany(
      { tenantId: context.tenantId, userUuid: context.userUuid, companyUuid: query.data.companyUuid, status: query.data.status },
      deps,
    );
    sendData(res, 200, runs.map(toPayrollRunResponse));
  });
}

export function calculatePayrollRunController(deps: PayrollDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;
    const params = payrollRunUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }
    const run = await calculatePayrollRun(
      { tenantId: context.tenantId, userUuid: context.userUuid, payrollRunUuid: params.data.payrollRunUuid },
      deps,
    );
    sendData(res, 200, toPayrollRunResponse(run));
  });
}

export function reviewPayrollRunController(deps: PayrollDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;
    const params = payrollRunUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }
    const run = await reviewPayrollRun(
      { tenantId: context.tenantId, userUuid: context.userUuid, payrollRunUuid: params.data.payrollRunUuid },
      deps,
    );
    sendData(res, 200, toPayrollRunResponse(run));
  });
}

export function approvePayrollRunController(deps: PayrollDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;
    const params = payrollRunUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }
    const run = await approvePayrollRun(
      { tenantId: context.tenantId, userUuid: context.userUuid, payrollRunUuid: params.data.payrollRunUuid },
      deps,
    );
    sendData(res, 200, toPayrollRunResponse(run));
  });
}

export function postPayrollRunController(deps: PayrollDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;
    const params = payrollRunUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }
    const body = postPayrollRunRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }
    const run = await postPayrollRun(
      { tenantId: context.tenantId, userUuid: context.userUuid, payrollRunUuid: params.data.payrollRunUuid, ...body.data },
      deps,
    );
    sendData(res, 200, toPayrollRunResponse(run));
  });
}

export function disbursePayrollRunController(deps: PayrollDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;
    const params = payrollRunUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }
    const run = await disbursePayrollRun(
      { tenantId: context.tenantId, userUuid: context.userUuid, payrollRunUuid: params.data.payrollRunUuid },
      deps,
    );
    sendData(res, 200, toPayrollRunResponse(run));
  });
}

export function getPayslipController(deps: PayrollDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;
    const params = payslipUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", params.error.issues);
      return;
    }
    const payslip = await getPayslip(
      { tenantId: context.tenantId, userUuid: context.userUuid, payslipUuid: params.data.payslipUuid },
      deps,
    );
    sendData(res, 200, toPayslipResponse(payslip));
  });
}

export function listPayslipsController(deps: PayrollDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;
    const query = listPayslipsQuerySchema.safeParse(req.query);
    if (!query.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", query.error.issues);
      return;
    }
    const list = await listPayslipsByCompany(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        companyUuid: query.data.companyUuid,
        payrollRunUuid: query.data.payrollRunUuid,
        employeeUuid: query.data.employeeUuid,
      },
      deps,
    );
    sendData(res, 200, list.map(toPayslipResponse));
  });
}
