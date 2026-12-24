import { Router } from "express";
import { createPermissionMiddleware } from "../../common/middleware/permission.middleware";
import { REPORTING_PERMISSIONS } from "./business/reporting-authorization";
import {
  ReportingDependencies,
  createReportingDependencies,
} from "./business/reporting.composition";
import {
  createDashboardController,
  createKpiController,
  getExecutiveDashboardController,
  getFinancialOverviewController,
  getOperationalReportController,
  listDashboardsController,
  listKpisController,
  updateDashboardController,
  updateKpiController,
} from "./presentation/controllers/v1/reporting.controller";

/** Resource-named router for Reports (Ch.81–82, ADR-040 — mounted at `/api/v1/reports`). */
export function createReportRouter(deps: ReportingDependencies): Router {
  const router = Router();
  const checker = deps.authorizationPermissionCheck;

  router.get(
    "/financial/overview",
    createPermissionMiddleware(REPORTING_PERMISSIONS.reportView, checker),
    getFinancialOverviewController(deps),
  );
  router.get(
    "/operational",
    createPermissionMiddleware(REPORTING_PERMISSIONS.reportView, checker),
    getOperationalReportController(deps),
  );

  return router;
}

export function createDefaultReportRouter(): Router {
  return createReportRouter(createReportingDependencies());
}

/** Resource-named router for Dashboards (Ch.83, ADR-040 — mounted at `/api/v1/dashboards`). Static `/executive` precedes any `/:dashboardUuid` route. */
export function createDashboardRouter(deps: ReportingDependencies): Router {
  const router = Router();
  const checker = deps.authorizationPermissionCheck;

  router.get(
    "/executive",
    createPermissionMiddleware(REPORTING_PERMISSIONS.dashboardView, checker),
    getExecutiveDashboardController(deps),
  );
  router.get(
    "/",
    createPermissionMiddleware(REPORTING_PERMISSIONS.dashboardView, checker),
    listDashboardsController(deps),
  );
  router.post(
    "/",
    createPermissionMiddleware(REPORTING_PERMISSIONS.dashboardManage, checker),
    createDashboardController(deps),
  );
  router.put(
    "/:dashboardUuid",
    createPermissionMiddleware(REPORTING_PERMISSIONS.dashboardManage, checker),
    updateDashboardController(deps),
  );

  return router;
}

export function createDefaultDashboardRouter(): Router {
  return createDashboardRouter(createReportingDependencies());
}

/** Resource-named router for KPIs (Ch.84, ADR-040 — mounted at `/api/v1/kpis`). */
export function createKpiRouter(deps: ReportingDependencies): Router {
  const router = Router();
  const checker = deps.authorizationPermissionCheck;

  router.get(
    "/",
    createPermissionMiddleware(REPORTING_PERMISSIONS.kpiView, checker),
    listKpisController(deps),
  );
  router.post(
    "/",
    createPermissionMiddleware(REPORTING_PERMISSIONS.kpiManage, checker),
    createKpiController(deps),
  );
  router.put(
    "/:kpiUuid",
    createPermissionMiddleware(REPORTING_PERMISSIONS.kpiManage, checker),
    updateKpiController(deps),
  );

  return router;
}

export function createDefaultKpiRouter(): Router {
  return createKpiRouter(createReportingDependencies());
}
