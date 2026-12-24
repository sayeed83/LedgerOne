import {
  createAttendance,
  getAttendance,
  listAttendancesByCompany,
  lockAttendance,
  lockAttendancePeriod,
  updateAttendance,
} from "./attendance.service";
import { AttendanceStatus } from "../domain/enums/attendance-status.enum";
import { EmployeeStatus } from "../domain/enums/employee-status.enum";
import {
  AttendanceAlreadyExistsError,
  AttendanceLockedError,
  AttendanceNotFoundError,
  AttendanceValidationError,
  PermissionDeniedError,
} from "../domain/errors/payroll.errors";
import {
  ACTOR_USER_UUID,
  ATTENDANCE_UUID,
  buildAttendance,
  buildEmployee,
  COMPANY_UUID,
  createPayrollDeps,
  EMPLOYEE_UUID,
} from "./test-support/fixtures";

const TENANT_ID = 1n;
const day = (iso: string) => new Date(`${iso}T00:00:00.000Z`);

describe("Attendance service (Ch.76, ATT-001, ATT-002, Example 76.11, ADR-037)", () => {
  it("records daily hours & overtime (Example 76.11), blocks duplicate day (Ch.76.8), and rejects Terminated employees", async () => {
    const deps = createPayrollDeps();
    deps.repository.findEmployeeByUuid.mockResolvedValue(buildEmployee({ status: EmployeeStatus.Active }));
    deps.repository.findAttendanceByEmployeeDate.mockResolvedValue(null);
    deps.repository.createAttendance.mockImplementation(async (_t, props) =>
      buildAttendance({
        status: props.status,
        regularHours: props.regularHours ?? "0.00",
        overtimeHours: props.overtimeHours ?? "0.00",
      }),
    );

    const created = await createAttendance(
      {
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        employeeUuid: EMPLOYEE_UUID,
        attendanceDate: day("2027-03-10"),
        status: AttendanceStatus.Present,
        regularHours: "160",
        overtimeHours: "10",
      },
      deps,
    );
    expect(created.regularHours).toBe("160.00");
    expect(created.overtimeHours).toBe("10.00");

    // Duplicate day blocked (Ch.76.8)
    deps.repository.findAttendanceByEmployeeDate.mockResolvedValue(created);
    await expect(
      createAttendance(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          employeeUuid: EMPLOYEE_UUID,
          attendanceDate: day("2027-03-10"),
          status: AttendanceStatus.Absent,
        },
        deps,
      ),
    ).rejects.toThrow(AttendanceAlreadyExistsError);

    // Terminated employee rejected
    deps.repository.findEmployeeByUuid.mockResolvedValue(buildEmployee({ status: EmployeeStatus.Terminated }));
    await expect(
      createAttendance(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          employeeUuid: EMPLOYEE_UUID,
          attendanceDate: day("2027-03-11"),
          status: AttendanceStatus.Present,
        },
        deps,
      ),
    ).rejects.toThrow(AttendanceValidationError);
  });

  it("validates clock range, locks records/periods immutably (ATT-001), and enforces AUTHZ-003", async () => {
    const deps = createPayrollDeps();
    deps.repository.findEmployeeByUuid.mockResolvedValue(buildEmployee({ status: EmployeeStatus.Active }));
    deps.repository.findAttendanceByEmployeeDate.mockResolvedValue(null);
    await expect(
      createAttendance(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          employeeUuid: EMPLOYEE_UUID,
          attendanceDate: day("2027-03-12"),
          status: AttendanceStatus.Present,
          clockInAt: new Date("2027-03-12T18:00:00.000Z"),
          clockOutAt: new Date("2027-03-12T09:00:00.000Z"),
        },
        deps,
      ),
    ).rejects.toThrow(AttendanceValidationError);

    deps.repository.findAttendanceByUuid.mockResolvedValue(buildAttendance({ isLocked: false }));
    deps.repository.updateAttendance.mockImplementation(async (_t, _u, props) =>
      buildAttendance({ isLocked: props.isLocked ?? false, regularHours: props.regularHours ?? "8.00" }),
    );
    const locked = await lockAttendance(
      { tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, attendanceUuid: ATTENDANCE_UUID },
      deps,
    );
    expect(locked.isLocked).toBe(true);

    deps.repository.findAttendanceByUuid.mockResolvedValue(locked);
    await expect(
      updateAttendance(
        { tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, attendanceUuid: ATTENDANCE_UUID, regularHours: "4" },
        deps,
      ),
    ).rejects.toThrow(AttendanceLockedError);

    deps.repository.lockAttendancesByPeriod.mockResolvedValue(20);
    const periodResult = await lockAttendancePeriod(
      {
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        companyUuid: COMPANY_UUID,
        fromDate: day("2027-03-01"),
        toDate: day("2027-03-31"),
      },
      deps,
    );
    expect(periodResult).toEqual({ lockedCount: 20 });

    deps.repository.findAttendanceByUuid.mockResolvedValue(null);
    await expect(
      getAttendance({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, attendanceUuid: "missing" }, deps),
    ).rejects.toThrow(AttendanceNotFoundError);

    const noPerm = createPayrollDeps([]);
    await expect(
      listAttendancesByCompany({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, companyUuid: COMPANY_UUID }, noPerm),
    ).rejects.toThrow(PermissionDeniedError);
  });
});
