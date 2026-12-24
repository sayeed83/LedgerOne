import { Request, Response } from "express";
import { ReportingDependencies } from "../../../business/reporting.composition";
import {
  createDashboard,
  createKpi,
  getExecutiveDashboard,
  getFinancialOverview,
  getOperationalReport,
  listDashboards,
  listKpis,
  updateDashboard,
  updateKpi,
} from "../../../business/reporting.service";
import {
  companyQuerySchema,
  createDashboardRequestSchema,
  createKpiRequestSchema,
  dashboardUuidParamSchema,
  kpiUuidParamSchema,
  updateDashboardRequestSchema,
  updateKpiRequestSchema,
} from "../../dto/requests/reporting.dto";
import {
  toDashboardResponse,
  toExecutiveDashboardResponse,
  toFinancialOverviewResponse,
  toKpiResponse,
  toOperationalReportResponse,
} from "../../dto/responses/reporting.response.dto";
import { getAuthenticatedContext } from "../../support/authenticated-context";
import { handleDomainErrors } from "../../support/handle-domain-errors";
import { sendData, sendError } from "../../support/response-envelope";

export function getFinancialOverviewController(deps: ReportingDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;
    const query = companyQuerySchema.safeParse(req.query);
    if (!query.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", query.error.issues);
      return;
    }
    const result = await getFinancialOverview(
      { tenantId: context.tenantId, userUuid: context.userUuid, companyUuid: query.data.companyUuid },
      deps,
    );
    sendData(res, 200, toFinancialOverviewResponse(result));
  });
}

export function getOperationalReportController(deps: ReportingDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;
    const query = companyQuerySchema.safeParse(req.query);
    if (!query.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", query.error.issues);
      return;
    }
    const result = await getOperationalReport(
      { tenantId: context.tenantId, userUuid: context.userUuid, companyUuid: query.data.companyUuid },
      deps,
    );
    sendData(res, 200, toOperationalReportResponse(result));
  });
}

export function getExecutiveDashboardController(deps: ReportingDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;
    const query = companyQuerySchema.safeParse(req.query);
    if (!query.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", query.error.issues);
      return;
    }
    const result = await getExecutiveDashboard(
      { tenantId: context.tenantId, userUuid: context.userUuid, companyUuid: query.data.companyUuid },
      deps,
    );
    sendData(res, 200, toExecutiveDashboardResponse(result));
  });
}

export function listDashboardsController(deps: ReportingDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;
    const query = companyQuerySchema.safeParse(req.query);
    if (!query.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", query.error.issues);
      return;
    }
    const list = await listDashboards(
      { tenantId: context.tenantId, userUuid: context.userUuid, companyUuid: query.data.companyUuid },
      deps,
    );
    sendData(res, 200, list.map(toDashboardResponse));
  });
}

export function createDashboardController(deps: ReportingDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;
    const body = createDashboardRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }
    const created = await createDashboard(
      { tenantId: context.tenantId, userUuid: context.userUuid, ...body.data },
      deps,
    );
    sendData(res, 201, toDashboardResponse(created));
  });
}

export function updateDashboardController(deps: ReportingDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;
    const params = dashboardUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Invalid dashboard UUID.", params.error.issues);
      return;
    }
    const body = updateDashboardRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }
    const updated = await updateDashboard(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        dashboardUuid: params.data.dashboardUuid,
        ...body.data,
      },
      deps,
    );
    sendData(res, 200, toDashboardResponse(updated));
  });
}

export function listKpisController(deps: ReportingDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;
    const query = companyQuerySchema.safeParse(req.query);
    if (!query.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", query.error.issues);
      return;
    }
    const list = await listKpis(
      { tenantId: context.tenantId, userUuid: context.userUuid, companyUuid: query.data.companyUuid },
      deps,
    );
    sendData(res, 200, list.map(toKpiResponse));
  });
}

export function createKpiController(deps: ReportingDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;
    const body = createKpiRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }
    const created = await createKpi(
      { tenantId: context.tenantId, userUuid: context.userUuid, ...body.data },
      deps,
    );
    sendData(res, 201, toKpiResponse(created));
  });
}

export function updateKpiController(deps: ReportingDependencies) {
  return handleDomainErrors(async (req: Request, res: Response): Promise<void> => {
    const context = getAuthenticatedContext(req, res);
    if (!context) return;
    const params = kpiUuidParamSchema.safeParse(req.params);
    if (!params.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Invalid KPI UUID.", params.error.issues);
      return;
    }
    const body = updateKpiRequestSchema.safeParse(req.body);
    if (!body.success) {
      sendError(res, 422, "VALIDATION_ERROR", "Request validation failed.", body.error.issues);
      return;
    }
    const updated = await updateKpi(
      {
        tenantId: context.tenantId,
        userUuid: context.userUuid,
        kpiUuid: params.data.kpiUuid,
        ...body.data,
      },
      deps,
    );
    sendData(res, 200, toKpiResponse(updated));
  });
}
