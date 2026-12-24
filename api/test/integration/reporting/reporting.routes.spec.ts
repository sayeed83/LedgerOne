import express, { NextFunction, Request, Response } from "express";
import request from "supertest";
import {
  createDashboardRouter,
  createKpiRouter,
  createReportRouter,
} from "../../../src/shared/reporting";
import { ReportingDependencies } from "../../../src/shared/reporting/business/reporting.composition";
import { KpiCadence, KpiMetricKey, KpiUnit } from "../../../src/shared/reporting/domain/enums/reporting.enums";
import {
  COMPANY_UUID,
  DASHBOARD_UUID,
  KPI_UUID,
  TENANT_ID,
  USER_UUID,
  createAllowAllPermissions,
  createFakeReportingRepository,
} from "../../../src/shared/reporting/business/test-support/fixtures";

function buildApp(deps: ReportingDependencies) {
  const app = express();
  app.use(express.json());
  app.use((req: Request, _res: Response, next: NextFunction) => {
    req.user = { userUuid: USER_UUID, tenantId: TENANT_ID, tokenId: "tok-1" };
    req.tenantId = TENANT_ID;
    next();
  });
  app.use("/api/v1/reports", createReportRouter(deps));
  app.use("/api/v1/dashboards", createDashboardRouter(deps));
  app.use("/api/v1/kpis", createKpiRouter(deps));
  return app;
}

describe("Reporting routes (Part 11 — Ch.81–84, ADR-040)", () => {
  it("GET /reports/financial/overview and /reports/operational return live snapshots without internal IDs", async () => {
    const deps: ReportingDependencies = {
      repository: createFakeReportingRepository(),
      authorizationPermissionCheck: createAllowAllPermissions(),
    };
    const app = buildApp(deps);

    const financial = await request(app).get(
      `/api/v1/reports/financial/overview?companyUuid=${COMPANY_UUID}`,
    );
    expect(financial.status).toBe(200);
    expect(financial.body.data.reportStatus).toBe("PROVISIONAL_UNAUDITED");
    expect(financial.body.data.id).toBeUndefined();
    expect(financial.body.data.tenantId).toBeUndefined();

    const operational = await request(app).get(
      `/api/v1/reports/operational?companyUuid=${COMPANY_UUID}`,
    );
    expect(operational.status).toBe(200);
    expect(operational.body.data.freshness).toBe("REAL_TIME");
    expect(operational.body.data.sales.outstandingAr).toBe("2500.0000");
    expect(operational.body.data.crm.weightedForecast).toBe("22500.0000");
  });

  it("supports /dashboards/executive, list, create, and update", async () => {
    const deps: ReportingDependencies = {
      repository: createFakeReportingRepository(),
      authorizationPermissionCheck: createAllowAllPermissions(),
    };
    const app = buildApp(deps);

    const exec = await request(app).get(`/api/v1/dashboards/executive?companyUuid=${COMPANY_UUID}`);
    expect(exec.status).toBe(200);
    expect(exec.body.data.widgets).toHaveLength(7);

    const created = await request(app).post("/api/v1/dashboards").send({
      companyUuid: COMPANY_UUID,
      name: "Sales Ops",
      roleName: "Sales Manager",
      widgets: ["SALES_SUMMARY", "CRM_PIPELINE"],
    });
    expect(created.status).toBe(201);
    expect(created.body.data.uuid).toBe(DASHBOARD_UUID);
    expect(created.body.data.id).toBeUndefined();

    const updated = await request(app).put(`/api/v1/dashboards/${DASHBOARD_UUID}`).send({
      name: "Sales Ops v2",
    });
    expect(updated.status).toBe(200);
    expect(updated.body.data.name).toBe("Sales Ops v2");
  });

  it("supports /kpis list, create, and update with live computed metrics", async () => {
    const deps: ReportingDependencies = {
      repository: createFakeReportingRepository(),
      authorizationPermissionCheck: createAllowAllPermissions(),
    };
    const app = buildApp(deps);

    const list = await request(app).get(`/api/v1/kpis?companyUuid=${COMPANY_UUID}`);
    expect(list.status).toBe(200);
    expect(list.body.data[0].actualValue).toBe("10000.0000");
    expect(list.body.data[0].onTarget).toBe(true);
    expect(list.body.data[0].id).toBeUndefined();

    const created = await request(app).post("/api/v1/kpis").send({
      companyUuid: COMPANY_UUID,
      code: "KPI_EMP",
      name: "Active Headcount",
      formulaDescription: "Count of non-terminated employees.",
      metricKey: KpiMetricKey.ActiveEmployees,
      unit: KpiUnit.Count,
      targetValue: "10",
      cadence: KpiCadence.Monthly,
    });
    expect(created.status).toBe(201);
    expect(created.body.data.actualValue).toBe("8");
    expect(created.body.data.onTarget).toBe(false);

    const updated = await request(app).put(`/api/v1/kpis/${KPI_UUID}`).send({
      targetValue: "8",
    });
    expect(updated.status).toBe(200);
    expect(updated.body.data.onTarget).toBe(true);
  });

  it("returns 403 when caller lacks reporting permission", async () => {
    const deps: ReportingDependencies = {
      repository: createFakeReportingRepository(),
      authorizationPermissionCheck: {
        hasPermission: jest.fn(async () => false),
      },
    };
    const app = buildApp(deps);

    const res = await request(app).get(
      `/api/v1/reports/financial/overview?companyUuid=${COMPANY_UUID}`,
    );
    expect(res.status).toBe(403);
  });
});
