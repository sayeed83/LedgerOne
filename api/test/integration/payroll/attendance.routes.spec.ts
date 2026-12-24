import express, { NextFunction, Request, Response } from "express";
import request from "supertest";
import { createAttendanceRouter } from "../../../src/shared/payroll";
import {
  ATTENDANCE_PERMISSIONS,
  AttendancePermissionKey,
} from "../../../src/shared/payroll/business/attendance-authorization";
import { PayrollDependencies } from "../../../src/shared/payroll/business/payroll.composition";
import { AttendanceStatus } from "../../../src/shared/payroll/domain/enums/attendance-status.enum";
import { EmployeeStatus } from "../../../src/shared/payroll/domain/enums/employee-status.enum";
import {
  ACTOR_USER_UUID,
  ATTENDANCE_UUID,
  buildAttendance,
  buildEmployee,
  COMPANY_UUID,
  createPayrollDeps,
  EMPLOYEE_UUID,
} from "../../../src/shared/payroll/business/test-support/fixtures";

const TENANT_ID = 1n;
const ALL_KEYS = Object.values(ATTENDANCE_PERMISSIONS) as AttendancePermissionKey[];

function buildApp(deps: PayrollDependencies) {
  const app = express();
  app.use(express.json());
  app.use((req: Request, _res: Response, next: NextFunction) => {
    req.user = { userUuid: ACTOR_USER_UUID, tenantId: TENANT_ID, tokenId: "tok-1" };
    req.tenantId = TENANT_ID;
    next();
  });
  app.use("/api/v1/attendances", createAttendanceRouter(deps));
  return app;
}

describe("Attendance routes (Ch.76, ADR-037)", () => {
  it("POST /api/v1/attendances records Attendance (201) without internal IDs", async () => {
    const deps = createPayrollDeps([ATTENDANCE_PERMISSIONS.create]);
    deps.repository.findEmployeeByUuid.mockResolvedValue(buildEmployee({ status: EmployeeStatus.Active }));
    deps.repository.findAttendanceByEmployeeDate.mockResolvedValue(null);
    deps.repository.createAttendance.mockResolvedValue(buildAttendance());

    const res = await request(buildApp(deps)).post("/api/v1/attendances").send({
      employeeUuid: EMPLOYEE_UUID,
      attendanceDate: "2027-03-10",
      status: AttendanceStatus.Present,
      regularHours: "8",
      overtimeHours: "1",
    });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe(AttendanceStatus.Present);
    expect(res.body.data.employeeUuid).toBe(EMPLOYEE_UUID);
    expect(res.body.data.id).toBeUndefined();
    expect(res.body.data.employeeId).toBeUndefined();
  });

  it("POST /lock-period and POST /:uuid/lock finalize records (ATT-001)", async () => {
    const deps = createPayrollDeps(ALL_KEYS);
    deps.repository.lockAttendancesByPeriod.mockResolvedValue(12);
    const periodRes = await request(buildApp(deps)).post("/api/v1/attendances/lock-period").send({
      companyUuid: COMPANY_UUID,
      fromDate: "2027-03-01",
      toDate: "2027-03-31",
    });
    expect(periodRes.status).toBe(200);
    expect(periodRes.body.data).toEqual({ lockedCount: 12 });

    deps.repository.findAttendanceByUuid.mockResolvedValue(buildAttendance({ isLocked: false }));
    deps.repository.updateAttendance.mockResolvedValue(buildAttendance({ isLocked: true }));
    const lockRes = await request(buildApp(deps)).post(`/api/v1/attendances/${ATTENDANCE_UUID}/lock`);
    expect(lockRes.status).toBe(200);
    expect(lockRes.body.data.isLocked).toBe(true);
  });

  it("fast-fails with 403 AUTHZ_PERMISSION_DENIED when permission is missing", async () => {
    const deps = createPayrollDeps([]);
    const res = await request(buildApp(deps))
      .get("/api/v1/attendances")
      .query({ companyUuid: COMPANY_UUID });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("AUTHZ_PERMISSION_DENIED");
    expect(deps.repository.listAttendancesByCompany).not.toHaveBeenCalled();
  });
});
