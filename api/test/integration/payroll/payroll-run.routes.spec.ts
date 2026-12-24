import express, { NextFunction, Request, Response } from "express";
import request from "supertest";
import {
  createPayrollRunRouter,
  createPayslipRouter,
  createSalaryStructureRouter,
} from "../../../src/shared/payroll";
import {
  PAYROLL_RUN_PERMISSIONS,
  PayrollRunPermissionKey,
} from "../../../src/shared/payroll/business/payroll-run-authorization";
import { PayrollDependencies } from "../../../src/shared/payroll/business/payroll.composition";
import { EmployeeStatus } from "../../../src/shared/payroll/domain/enums/employee-status.enum";
import { PayrollRunStatus } from "../../../src/shared/payroll/domain/enums/payroll-run-status.enum";
import {
  ACTOR_USER_UUID,
  APPROVER_USER_UUID,
  buildEmployee,
  buildPayrollRun,
  buildPayslip,
  buildSalaryStructure,
  COMPANY_UUID,
  createPayrollDeps,
  CURRENCY_UUID,
  EMPLOYEE_UUID,
  PAYROLL_RUN_UUID,
  PAYSLIP_UUID,
} from "../../../src/shared/payroll/business/test-support/fixtures";

const TENANT_ID = 1n;
const ALL_KEYS = Object.values(PAYROLL_RUN_PERMISSIONS) as PayrollRunPermissionKey[];

function buildApp(deps: PayrollDependencies, callerUuid = ACTOR_USER_UUID) {
  const app = express();
  app.use(express.json());
  app.use((req: Request, _res: Response, next: NextFunction) => {
    req.user = { userUuid: callerUuid, tenantId: TENANT_ID, tokenId: "tok-1" };
    req.tenantId = TENANT_ID;
    next();
  });
  app.use("/api/v1/salary-structures", createSalaryStructureRouter(deps));
  app.use("/api/v1/payroll-runs", createPayrollRunRouter(deps));
  app.use("/api/v1/payslips", createPayslipRouter(deps));
  return app;
}

describe("Salary, Payroll Run & Payslip routes (Ch.78–80, ADR-039)", () => {
  it("POST /salary-structures and /payroll-runs work without leaking internal IDs", async () => {
    const deps = createPayrollDeps(ALL_KEYS);
    deps.repository.findEmployeeByUuid.mockResolvedValue(buildEmployee({ status: EmployeeStatus.Active }));
    deps.repository.findOverlappingSalaryStructure.mockResolvedValue(null);
    deps.repository.createSalaryStructure.mockResolvedValue(buildSalaryStructure());

    const sal = await request(buildApp(deps)).post("/api/v1/salary-structures").send({
      employeeUuid: EMPLOYEE_UUID,
      currencyUuid: CURRENCY_UUID,
      baseSalary: "5500",
      allowancesTotal: "500",
      incomeTaxRate: "15",
      insuranceRate: "5",
      effectiveFrom: "2027-01-01",
    });
    expect(sal.status).toBe(201);
    expect(sal.body.data.employeeId).toBeUndefined();

    deps.repository.findPayrollRunByNumber.mockResolvedValue(null);
    deps.repository.createPayrollRun.mockResolvedValue(buildPayrollRun());
    const run = await request(buildApp(deps)).post("/api/v1/payroll-runs").send({
      companyUuid: COMPANY_UUID,
      runNumber: "PR-2027-03",
      currencyUuid: CURRENCY_UUID,
      periodStart: "2027-03-01",
      periodEnd: "2027-03-31",
      postingDate: "2027-03-31",
    });
    expect(run.status).toBe(201);
    expect(run.body.data.id).toBeUndefined();
  });

  it("POST .../approve enforces APR-002; GET /payslips is read-only (PSL-003)", async () => {
    const deps = createPayrollDeps(ALL_KEYS);
    deps.repository.findPayrollRunByUuid.mockResolvedValue(
      buildPayrollRun({ status: PayrollRunStatus.Reviewed }),
    );
    deps.repository.countUnlockedAttendancesInPeriod.mockResolvedValue(0);
    deps.repository.countPendingLeavesInPeriod.mockResolvedValue(0);
    deps.repository.updatePayrollRun.mockResolvedValue(buildPayrollRun({ status: PayrollRunStatus.Approved }));

    const selfApprove = await request(buildApp(deps, ACTOR_USER_UUID)).post(
      `/api/v1/payroll-runs/${PAYROLL_RUN_UUID}/approve`,
    );
    expect(selfApprove.status).toBe(403);
    expect(selfApprove.body.error.code).toBe("PAY_RUN_SELF_APPROVAL");

    const okApprove = await request(buildApp(deps, APPROVER_USER_UUID)).post(
      `/api/v1/payroll-runs/${PAYROLL_RUN_UUID}/approve`,
    );
    expect(okApprove.status).toBe(200);

    deps.repository.findPayslipByUuid.mockResolvedValue(buildPayslip());
    const slip = await request(buildApp(deps)).get(`/api/v1/payslips/${PAYSLIP_UUID}`);
    expect(slip.status).toBe(200);
    expect(slip.body.data.netPay).toBe("4800.0000");
    expect(slip.body.data.payrollRunId).toBeUndefined();

    const del = await request(buildApp(deps)).delete(`/api/v1/payslips/${PAYSLIP_UUID}`);
    expect(del.status).toBe(404);
  });

  it("fast-fails with 403 AUTHZ_PERMISSION_DENIED when permission is missing", async () => {
    const deps = createPayrollDeps([]);
    const res = await request(buildApp(deps))
      .get("/api/v1/payroll-runs")
      .query({ companyUuid: COMPANY_UUID });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("AUTHZ_PERMISSION_DENIED");
    expect(deps.repository.listPayrollRunsByCompany).not.toHaveBeenCalled();
  });
});
