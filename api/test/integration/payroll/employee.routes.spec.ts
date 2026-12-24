import express, { NextFunction, Request, Response } from "express";
import request from "supertest";
import { createEmployeeRouter } from "../../../src/shared/payroll";
import { EMPLOYEE_PERMISSIONS, EmployeePermissionKey } from "../../../src/shared/payroll/business/employee-authorization";
import { PayrollDependencies } from "../../../src/shared/payroll/business/payroll.composition";
import { EmployeeStatus } from "../../../src/shared/payroll/domain/enums/employee-status.enum";
import {
  ACTOR_USER_UUID,
  buildEmployee,
  COMPANY_UUID,
  createPayrollDeps,
  CURRENCY_UUID,
  DEPARTMENT_UUID,
  EMPLOYEE_UUID,
  LINKED_USER_UUID,
} from "../../../src/shared/payroll/business/test-support/fixtures";

const TENANT_ID = 1n;
const ALL_KEYS = Object.values(EMPLOYEE_PERMISSIONS) as EmployeePermissionKey[];

function buildApp(deps: PayrollDependencies) {
  const app = express();
  app.use(express.json());
  app.use((req: Request, _res: Response, next: NextFunction) => {
    req.user = { userUuid: ACTOR_USER_UUID, tenantId: TENANT_ID, tokenId: "tok-1" };
    req.tenantId = TENANT_ID;
    next();
  });
  app.use("/api/v1/employees", createEmployeeRouter(deps));
  return app;
}

describe("Employee routes (Ch.75, ADR-036)", () => {
  it("POST /api/v1/employees creates an Employee (201) without internal IDs", async () => {
    const deps = createPayrollDeps([EMPLOYEE_PERMISSIONS.create]);
    deps.repository.findEmployeeByCode.mockResolvedValue(null);
    deps.repository.createEmployee.mockResolvedValue(buildEmployee());

    const res = await request(buildApp(deps)).post("/api/v1/employees").send({
      companyUuid: COMPANY_UUID,
      departmentUuid: DEPARTMENT_UUID,
      employeeCode: "EMP-001",
      fullName: "Priya Sharma",
      hireDate: "2027-03-01",
    });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe(EmployeeStatus.OnProbation);
    expect(res.body.data.isCompensationDefined).toBe(false);
    expect(res.body.data.id).toBeUndefined();
    expect(res.body.data.tenantId).toBeUndefined();
  });

  it("compensation, link-user, confirm, and terminate endpoints work without DELETE (EMP-002–EMP-004)", async () => {
    const deps = createPayrollDeps(ALL_KEYS);
    deps.repository.findEmployeeByUuid.mockResolvedValue(buildEmployee());
    deps.repository.updateEmployee.mockImplementation(async (_t, _u, props) =>
      buildEmployee({
        status: props.status ?? EmployeeStatus.OnProbation,
        userUuid: props.userUuid ?? null,
        currencyUuid: props.currencyUuid ?? null,
        baseSalary: props.baseSalary ?? null,
      }),
    );

    const comp = await request(buildApp(deps))
      .put(`/api/v1/employees/${EMPLOYEE_UUID}/compensation`)
      .send({
        currencyUuid: CURRENCY_UUID,
        baseSalary: "8500",
        compensationEffectiveDate: "2027-03-01",
      });
    expect(comp.status).toBe(200);
    expect(comp.body.data.isCompensationDefined).toBe(true);

    const linked = await request(buildApp(deps))
      .put(`/api/v1/employees/${EMPLOYEE_UUID}/link-user`)
      .send({ linkedUserUuid: LINKED_USER_UUID });
    expect(linked.status).toBe(200);
    expect(linked.body.data.userUuid).toBe(LINKED_USER_UUID);

    const confirmed = await request(buildApp(deps)).post(`/api/v1/employees/${EMPLOYEE_UUID}/confirm`);
    expect(confirmed.status).toBe(200);
    expect(confirmed.body.data.status).toBe(EmployeeStatus.Active);

    const terminated = await request(buildApp(deps))
      .post(`/api/v1/employees/${EMPLOYEE_UUID}/terminate`)
      .send({ reason: "Completed contract" });
    expect(terminated.status).toBe(200);
    expect(terminated.body.data.status).toBe(EmployeeStatus.Terminated);

    const del = await request(buildApp(deps)).delete(`/api/v1/employees/${EMPLOYEE_UUID}`);
    expect(del.status).toBe(404);
  });

  it("fast-fails with 403 AUTHZ_PERMISSION_DENIED when permission is missing", async () => {
    const deps = createPayrollDeps([]);
    const res = await request(buildApp(deps))
      .get("/api/v1/employees")
      .query({ companyUuid: COMPANY_UUID });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("AUTHZ_PERMISSION_DENIED");
    expect(deps.repository.listEmployeesByCompany).not.toHaveBeenCalled();
  });
});
