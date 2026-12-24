import express, { NextFunction, Request, Response } from "express";
import request from "supertest";
import { createLeaveRouter } from "../../../src/shared/payroll";
import { LEAVE_PERMISSIONS, LeavePermissionKey } from "../../../src/shared/payroll/business/leave-authorization";
import { PayrollDependencies } from "../../../src/shared/payroll/business/payroll.composition";
import { EmployeeStatus } from "../../../src/shared/payroll/domain/enums/employee-status.enum";
import { LeaveStatus } from "../../../src/shared/payroll/domain/enums/leave-status.enum";
import { LeaveType } from "../../../src/shared/payroll/domain/enums/leave-type.enum";
import {
  ACTOR_USER_UUID,
  APPROVER_USER_UUID,
  buildEmployee,
  buildLeaveBalance,
  buildLeaveRequest,
  COMPANY_UUID,
  createPayrollDeps,
  EMPLOYEE_UUID,
  LEAVE_REQUEST_UUID,
} from "../../../src/shared/payroll/business/test-support/fixtures";

const TENANT_ID = 1n;
const ALL_KEYS = Object.values(LEAVE_PERMISSIONS) as LeavePermissionKey[];

function buildApp(deps: PayrollDependencies, callerUuid = ACTOR_USER_UUID) {
  const app = express();
  app.use(express.json());
  app.use((req: Request, _res: Response, next: NextFunction) => {
    req.user = { userUuid: callerUuid, tenantId: TENANT_ID, tokenId: "tok-1" };
    req.tenantId = TENANT_ID;
    next();
  });
  app.use("/api/v1/leaves", createLeaveRouter(deps));
  return app;
}

describe("Leave routes (Ch.77, ADR-038)", () => {
  it("PUT /balances and POST /api/v1/leaves work without leaking internal IDs", async () => {
    const deps = createPayrollDeps(ALL_KEYS);
    deps.repository.findEmployeeByUuid.mockResolvedValue(buildEmployee({ status: EmployeeStatus.Active }));
    deps.repository.upsertLeaveBalance.mockResolvedValue(buildLeaveBalance());
    const bal = await request(buildApp(deps)).put("/api/v1/leaves/balances").send({
      employeeUuid: EMPLOYEE_UUID,
      leaveType: LeaveType.Vacation,
      year: 2027,
      accruedDays: "10",
    });
    expect(bal.status).toBe(200);
    expect(bal.body.data.remainingDays).toBe("10.00");
    expect(bal.body.data.employeeId).toBeUndefined();

    deps.repository.findOverlappingApprovedLeave.mockResolvedValue(null);
    deps.repository.createLeaveRequest.mockResolvedValue(buildLeaveRequest());
    const reqRes = await request(buildApp(deps)).post("/api/v1/leaves").send({
      employeeUuid: EMPLOYEE_UUID,
      leaveType: LeaveType.Vacation,
      startDate: "2027-04-05",
      endDate: "2027-04-09",
    });
    expect(reqRes.status).toBe(201);
    expect(reqRes.body.data.isPaid).toBe(true);
    expect(reqRes.body.data.id).toBeUndefined();
  });

  it("POST /:uuid/approve enforces self-approval (403) and succeeds for approver", async () => {
    const deps = createPayrollDeps(ALL_KEYS);
    deps.repository.findLeaveRequestByUuid.mockResolvedValue(buildLeaveRequest());
    deps.repository.findEmployeeById.mockResolvedValue(buildEmployee({ status: EmployeeStatus.Active }));
    deps.repository.findOverlappingApprovedLeave.mockResolvedValue(null);
    deps.repository.findLeaveBalance.mockResolvedValue(buildLeaveBalance());
    deps.repository.findAttendanceByEmployeeDate.mockResolvedValue(null);
    deps.repository.updateLeaveRequest.mockResolvedValue(buildLeaveRequest({ status: LeaveStatus.Approved }));

    const selfRes = await request(buildApp(deps, ACTOR_USER_UUID)).post(`/api/v1/leaves/${LEAVE_REQUEST_UUID}/approve`);
    expect(selfRes.status).toBe(403);
    expect(selfRes.body.error.code).toBe("PAY_LEAVE_SELF_APPROVAL");

    const okRes = await request(buildApp(deps, APPROVER_USER_UUID)).post(`/api/v1/leaves/${LEAVE_REQUEST_UUID}/approve`);
    expect(okRes.status).toBe(200);
    expect(okRes.body.data.status).toBe(LeaveStatus.Approved);
  });

  it("fast-fails with 403 AUTHZ_PERMISSION_DENIED when permission is missing", async () => {
    const deps = createPayrollDeps([]);
    const res = await request(buildApp(deps)).get("/api/v1/leaves").query({ companyUuid: COMPANY_UUID });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("AUTHZ_PERMISSION_DENIED");
    expect(deps.repository.listLeaveRequestsByCompany).not.toHaveBeenCalled();
  });
});
