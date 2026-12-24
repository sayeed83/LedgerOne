import {
  approveLeaveRequest,
  createLeaveRequest,
  getLeaveRequest,
  listLeaveRequestsByCompany,
  markLeaveTaken,
  rejectLeaveRequest,
  setLeaveBalance,
} from "./leave.service";
import { AttendanceStatus } from "../domain/enums/attendance-status.enum";
import { EmployeeStatus } from "../domain/enums/employee-status.enum";
import { LeaveStatus } from "../domain/enums/leave-status.enum";
import { LeaveType } from "../domain/enums/leave-type.enum";
import {
  AttendanceLockedError,
  LeaveInsufficientBalanceError,
  LeaveOverlapError,
  LeaveRequestNotFoundError,
  LeaveSelfApprovalError,
  PermissionDeniedError,
} from "../domain/errors/payroll.errors";
import {
  ACTOR_USER_UUID,
  APPROVER_USER_UUID,
  buildAttendance,
  buildEmployee,
  buildLeaveBalance,
  buildLeaveRequest,
  COMPANY_UUID,
  createPayrollDeps,
  EMPLOYEE_UUID,
  LEAVE_REQUEST_UUID,
} from "./test-support/fixtures";

const TENANT_ID = 1n;
const day = (iso: string) => new Date(`${iso}T00:00:00.000Z`);

describe("Leave service (Ch.77, LEV-001–LEV-003, APR-002, Example 77.11, ADR-038)", () => {
  it("creates request with fixed paid/unpaid policy (LEV-003) and blocks overlapping dates (Ch.77.8)", async () => {
    const deps = createPayrollDeps();
    deps.repository.findEmployeeByUuid.mockResolvedValue(buildEmployee({ status: EmployeeStatus.Active }));
    deps.repository.findOverlappingApprovedLeave.mockResolvedValue(null);
    deps.repository.createLeaveRequest.mockImplementation(async (_t, props) =>
      buildLeaveRequest({
        leaveType: props.leaveType,
        isPaid: props.isPaid,
        daysRequested: props.daysRequested,
      }),
    );

    const unpaid = await createLeaveRequest(
      {
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        employeeUuid: EMPLOYEE_UUID,
        leaveType: LeaveType.Unpaid,
        startDate: day("2027-04-05"),
        endDate: day("2027-04-09"),
      },
      deps,
    );
    expect(unpaid.isPaid).toBe(false);
    expect(unpaid.daysRequested).toBe("5.00");

    deps.repository.findOverlappingApprovedLeave.mockResolvedValue(buildLeaveRequest({ status: LeaveStatus.Approved }));
    await expect(
      createLeaveRequest(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          employeeUuid: EMPLOYEE_UUID,
          leaveType: LeaveType.Vacation,
          startDate: day("2027-04-07"),
          endDate: day("2027-04-10"),
        },
        deps,
      ),
    ).rejects.toThrow(LeaveOverlapError);
  });

  it("approves Vacation Leave (Example 77.11: 10d - 5d = 5d), syncs 5 Attendance rows (LEV-002), and rejects self-approval (APR-002)", async () => {
    const deps = createPayrollDeps();
    deps.repository.findLeaveRequestByUuid.mockResolvedValue(buildLeaveRequest());
    deps.repository.findEmployeeById.mockResolvedValue(buildEmployee({ status: EmployeeStatus.Active }));
    deps.repository.findOverlappingApprovedLeave.mockResolvedValue(null);
    deps.repository.findLeaveBalance.mockResolvedValue(buildLeaveBalance({ accruedDays: "10.00", usedDays: "0.00" }));
    deps.repository.findAttendanceByEmployeeDate.mockResolvedValue(null);
    deps.repository.updateLeaveRequest.mockImplementation(async (_t, _u, props) =>
      buildLeaveRequest({ status: props.status ?? LeaveStatus.Approved, approvedByUserUuid: props.approvedByUserUuid ?? null }),
    );

    // Self-approval blocked
    await expect(
      approveLeaveRequest(
        { tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, leaveRequestUuid: LEAVE_REQUEST_UUID },
        deps,
      ),
    ).rejects.toThrow(LeaveSelfApprovalError);

    const approved = await approveLeaveRequest(
      { tenantId: TENANT_ID, userUuid: APPROVER_USER_UUID, leaveRequestUuid: LEAVE_REQUEST_UUID },
      deps,
    );
    expect(approved.status).toBe(LeaveStatus.Approved);
    expect(deps.repository.incrementLeaveBalanceUsed).toHaveBeenCalledWith(TENANT_ID, 20n, "5.00", null, "fake-tx");
    expect(deps.repository.createAttendance).toHaveBeenCalledTimes(5);
    expect(deps.repository.createAttendance).toHaveBeenCalledWith(
      TENANT_ID,
      expect.objectContaining({ status: AttendanceStatus.OnLeavePaid }),
      "fake-tx",
    );

    // Insufficient balance blocked (LEV-001)
    deps.repository.findLeaveBalance.mockResolvedValue(buildLeaveBalance({ accruedDays: "3.00", usedDays: "0.00" }));
    await expect(
      approveLeaveRequest(
        { tenantId: TENANT_ID, userUuid: APPROVER_USER_UUID, leaveRequestUuid: LEAVE_REQUEST_UUID },
        deps,
      ),
    ).rejects.toThrow(LeaveInsufficientBalanceError);

    // Locked attendance day blocked (ATT-001)
    deps.repository.findLeaveBalance.mockResolvedValue(buildLeaveBalance({ accruedDays: "10.00", usedDays: "0.00" }));
    deps.repository.findAttendanceByEmployeeDate.mockResolvedValue(buildAttendance({ isLocked: true }));
    await expect(
      approveLeaveRequest(
        { tenantId: TENANT_ID, userUuid: APPROVER_USER_UUID, leaveRequestUuid: LEAVE_REQUEST_UUID },
        deps,
      ),
    ).rejects.toThrow(AttendanceLockedError);
  });

  it("supports Bereavement exemption (Ch.77.12), balance upsert, reject/taken transitions, and AUTHZ-003", async () => {
    const deps = createPayrollDeps();
    deps.repository.findEmployeeByUuid.mockResolvedValue(buildEmployee());
    deps.repository.upsertLeaveBalance.mockResolvedValue(buildLeaveBalance());
    const balance = await setLeaveBalance(
      {
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        employeeUuid: EMPLOYEE_UUID,
        leaveType: LeaveType.Vacation,
        year: 2027,
        accruedDays: "10",
      },
      deps,
    );
    expect(balance.remainingDays).toBe("10.00");

    // Bereavement bypasses balance check
    deps.repository.findLeaveRequestByUuid.mockResolvedValue(
      buildLeaveRequest({ leaveType: LeaveType.Bereavement, isPaid: true, daysRequested: "3.00" }),
    );
    deps.repository.findEmployeeById.mockResolvedValue(buildEmployee({ status: EmployeeStatus.Active }));
    deps.repository.findOverlappingApprovedLeave.mockResolvedValue(null);
    deps.repository.findAttendanceByEmployeeDate.mockResolvedValue(null);
    deps.repository.updateLeaveRequest.mockImplementation(async (_t, _u, props) =>
      buildLeaveRequest({ status: props.status ?? LeaveStatus.Approved }),
    );
    const bereavementApproved = await approveLeaveRequest(
      { tenantId: TENANT_ID, userUuid: APPROVER_USER_UUID, leaveRequestUuid: LEAVE_REQUEST_UUID },
      deps,
    );
    expect(bereavementApproved.status).toBe(LeaveStatus.Approved);
    expect(deps.repository.findLeaveBalance).not.toHaveBeenCalled();

    deps.repository.findLeaveRequestByUuid.mockResolvedValue(buildLeaveRequest({ status: LeaveStatus.Approved }));
    expect(
      (await markLeaveTaken({ tenantId: TENANT_ID, userUuid: APPROVER_USER_UUID, leaveRequestUuid: LEAVE_REQUEST_UUID }, deps)).status,
    ).toBe(LeaveStatus.Taken);

    deps.repository.findLeaveRequestByUuid.mockResolvedValue(buildLeaveRequest({ status: LeaveStatus.Requested }));
    expect(
      (await rejectLeaveRequest({ tenantId: TENANT_ID, userUuid: APPROVER_USER_UUID, leaveRequestUuid: LEAVE_REQUEST_UUID, rejectionReason: "Peak season" }, deps)).status,
    ).toBe(LeaveStatus.Rejected);

    deps.repository.findLeaveRequestByUuid.mockResolvedValue(null);
    await expect(
      getLeaveRequest({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, leaveRequestUuid: "missing" }, deps),
    ).rejects.toThrow(LeaveRequestNotFoundError);

    const noPerm = createPayrollDeps([]);
    await expect(
      listLeaveRequestsByCompany({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, companyUuid: COMPANY_UUID }, noPerm),
    ).rejects.toThrow(PermissionDeniedError);
  });
});
