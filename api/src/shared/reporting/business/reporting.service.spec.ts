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
} from "./reporting.service";
import {
  DashboardNameExistsError,
  DashboardNotFoundError,
  KpiCodeExistsError,
  KpiNotFoundError,
  PermissionDeniedError,
  ReportingValidationError,
} from "./reporting-errors";
import { KpiCadence, KpiMetricKey, KpiUnit } from "../domain/enums/reporting.enums";
import {
  COMPANY_UUID,
  DASHBOARD_UUID,
  KPI_UUID,
  TENANT_ID,
  USER_UUID,
  buildDashboard,
  buildFinancialOverview,
  buildKpi,
  createAllowAllPermissions,
  createFakeReportingRepository,
} from "./test-support/fixtures";

describe("Reporting Service (Part 11 — Ch.81–84, ADR-040)", () => {
  it("discloses PROVISIONAL_UNAUDITED and balanced status for Financial Overview (Ch.81.8)", async () => {
    const repository = createFakeReportingRepository();
    const deps = { repository, authorizationPermissionCheck: createAllowAllPermissions() };

    const result = await getFinancialOverview(
      { tenantId: TENANT_ID, userUuid: USER_UUID, companyUuid: COMPANY_UUID },
      deps,
    );

    expect(result.reportStatus).toBe("PROVISIONAL_UNAUDITED");
    expect(result.isBalanced).toBe(true);
    expect(result.multiCompanyEliminationStatus).toBe("DEFERRED_PER_CH2_22");
    expect(result.drillDownLinks.length).toBeGreaterThanOrEqual(3);
  });

  it("reports FINAL_CLOSED when all Fiscal Periods are Closed", async () => {
    const repository = createFakeReportingRepository();
    repository.getFinancialOverview.mockResolvedValueOnce(
      buildFinancialOverview({
        reportStatus: "FINAL_CLOSED",
        openFiscalPeriodsCount: 0,
        closedFiscalPeriodsCount: 12,
      }),
    );
    const deps = { repository, authorizationPermissionCheck: createAllowAllPermissions() };

    const result = await getFinancialOverview(
      { tenantId: TENANT_ID, userUuid: USER_UUID, companyUuid: COMPANY_UUID },
      deps,
    );

    expect(result.reportStatus).toBe("FINAL_CLOSED");
  });

  it("returns live Operational Report with read-only notice and drill-down links (Ch.82)", async () => {
    const repository = createFakeReportingRepository();
    const deps = { repository, authorizationPermissionCheck: createAllowAllPermissions() };

    const result = await getOperationalReport(
      { tenantId: TENANT_ID, userUuid: USER_UUID, companyUuid: COMPANY_UUID },
      deps,
    );

    expect(result.freshness).toBe("REAL_TIME");
    expect(result.readOnlyNotice).toMatch(/OPR-003/);
    expect(result.drillDownLinks).toHaveLength(6);
  });

  it("returns Executive Dashboard widgets with per-widget freshness (Ch.83)", async () => {
    const repository = createFakeReportingRepository();
    const deps = { repository, authorizationPermissionCheck: createAllowAllPermissions() };

    const result = await getExecutiveDashboard(
      { tenantId: TENANT_ID, userUuid: USER_UUID, companyUuid: COMPANY_UUID },
      deps,
    );

    expect(result.widgets).toHaveLength(7);
    expect(result.widgets.every((w) => w.freshness === "REAL_TIME")).toBe(true);
  });

  it("enforces dashboard permission, unique name, and widget validation (Ch.83)", async () => {
    const repository = createFakeReportingRepository();
    const denyAll = {
      hasPermission: jest.fn(async () => false),
    };

    await expect(
      listDashboards(
        { tenantId: TENANT_ID, userUuid: USER_UUID, companyUuid: COMPANY_UUID },
        { repository, authorizationPermissionCheck: denyAll },
      ),
    ).rejects.toThrow(PermissionDeniedError);

    const deps = { repository, authorizationPermissionCheck: createAllowAllPermissions() };
    await expect(
      createDashboard(
        {
          tenantId: TENANT_ID,
          userUuid: USER_UUID,
          companyUuid: COMPANY_UUID,
          name: "Bad",
          roleName: "Accountant",
          widgets: ["UNKNOWN_WIDGET"],
        },
        deps,
      ),
    ).rejects.toThrow(ReportingValidationError);

    repository.findDashboardByName.mockResolvedValueOnce(buildDashboard());
    await expect(
      createDashboard(
        {
          tenantId: TENANT_ID,
          userUuid: USER_UUID,
          companyUuid: COMPANY_UUID,
          name: "Executive Overview",
          roleName: "Accountant",
          widgets: ["FINANCIAL_OVERVIEW"],
        },
        deps,
      ),
    ).rejects.toThrow(DashboardNameExistsError);

    repository.findDashboardByUuid.mockResolvedValueOnce(null);
    await expect(
      updateDashboard(
        { tenantId: TENANT_ID, userUuid: USER_UUID, dashboardUuid: DASHBOARD_UUID, name: "New" },
        deps,
      ),
    ).rejects.toThrow(DashboardNotFoundError);
  });

  it("computes live KPI actualValue, variance, and onTarget status including lower-is-better AR (Ch.84)", async () => {
    const repository = createFakeReportingRepository();
    repository.listKpisByCompany.mockResolvedValueOnce([
      buildKpi({
        code: "KPI_REV",
        metricKey: KpiMetricKey.NetRevenue,
        unit: KpiUnit.Currency,
        targetValue: "8000.0000",
      }),
      buildKpi({
        uuid: "55555555-5555-4555-8555-555555555555",
        code: "KPI_AR",
        metricKey: KpiMetricKey.OutstandingAr,
        unit: KpiUnit.Currency,
        targetValue: "3000.0000",
      }),
      buildKpi({
        uuid: "66666666-6666-4666-8666-666666666666",
        code: "KPI_CONV",
        metricKey: KpiMetricKey.LeadConversionRate,
        unit: KpiUnit.Percent,
        targetValue: null,
      }),
      buildKpi({
        uuid: "77777777-7777-4777-8777-777777777777",
        code: "KPI_GM",
        metricKey: KpiMetricKey.GrossMarginPercent,
        unit: KpiUnit.Percent,
        targetValue: "50.00",
      }),
    ]);
    const deps = { repository, authorizationPermissionCheck: createAllowAllPermissions() };

    const results = await listKpis(
      { tenantId: TENANT_ID, userUuid: USER_UUID, companyUuid: COMPANY_UUID },
      deps,
    );

    expect(results).toHaveLength(4);
    expect(results[0]?.actualValue).toBe("10000.0000");
    expect(results[0]?.variance).toBe("2000.0000");
    expect(results[0]?.onTarget).toBe(true);

    // Outstanding AR 2500 <= target 3000 => onTarget true
    expect(results[1]?.actualValue).toBe("2500.0000");
    expect(results[1]?.onTarget).toBe(true);

    // Nullable target during baseline establishment (Ch.84.12)
    expect(results[2]?.actualValue).toBe("30.00");
    expect(results[2]?.variance).toBeNull();
    expect(results[2]?.onTarget).toBeNull();

    // Gross margin (10000 - 6000) / 10000 = 40% < 50% => onTarget false
    expect(results[3]?.actualValue).toBe("40.00");
    expect(results[3]?.variance).toBe("-10.00");
    expect(results[3]?.onTarget).toBe(false);
  });

  it("validates KPI creation uniqueness and update existence (Ch.84)", async () => {
    const repository = createFakeReportingRepository();
    const deps = { repository, authorizationPermissionCheck: createAllowAllPermissions() };

    repository.findKpiByCode.mockResolvedValueOnce(buildKpi());
    await expect(
      createKpi(
        {
          tenantId: TENANT_ID,
          userUuid: USER_UUID,
          companyUuid: COMPANY_UUID,
          code: "kpi_rev",
          name: "Revenue",
          formulaDescription: "Sum of posted invoices.",
          metricKey: KpiMetricKey.NetRevenue,
          unit: KpiUnit.Currency,
          cadence: KpiCadence.Monthly,
        },
        deps,
      ),
    ).rejects.toThrow(KpiCodeExistsError);

    repository.findKpiByUuid.mockResolvedValueOnce(null);
    await expect(
      updateKpi(
        { tenantId: TENANT_ID, userUuid: USER_UUID, kpiUuid: KPI_UUID, name: "Updated" },
        deps,
      ),
    ).rejects.toThrow(KpiNotFoundError);
  });
});
