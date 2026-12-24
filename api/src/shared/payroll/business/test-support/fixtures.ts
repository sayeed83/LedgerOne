import type { IAccountingJournalPostingContract } from "../../../accounting/module.manifest";
import type { IAuthorizationPermissionCheckContract } from "../../../authorization/module.manifest";
import { Attendance } from "../../domain/entities/attendance.entity";
import { Employee } from "../../domain/entities/employee.entity";
import { LeaveBalance } from "../../domain/entities/leave-balance.entity";
import { LeaveRequest } from "../../domain/entities/leave-request.entity";
import { PayrollRun } from "../../domain/entities/payroll-run.entity";
import { Payslip } from "../../domain/entities/payslip.entity";
import { SalaryStructure } from "../../domain/entities/salary-structure.entity";
import { AttendanceStatus } from "../../domain/enums/attendance-status.enum";
import { EmployeeStatus } from "../../domain/enums/employee-status.enum";
import { LeaveStatus } from "../../domain/enums/leave-status.enum";
import { LeaveType } from "../../domain/enums/leave-type.enum";
import { PayrollRunStatus } from "../../domain/enums/payroll-run-status.enum";
import { IPayrollRepository } from "../../domain/interfaces/payroll-repository.interface";
import { ITransactionRunner } from "../../domain/interfaces/transaction-runner.interface";

export const ACTOR_USER_UUID = "00000000-0000-0000-0000-000000000099";
export const APPROVER_USER_UUID = "00000000-0000-0000-0000-000000000088";
export const LINKED_USER_UUID = "00000000-0000-0000-0000-000000000055";
export const COMPANY_UUID = "00000000-0000-0000-0000-000000000100";
export const DEPARTMENT_UUID = "00000000-0000-0000-0000-000000000400";
export const CURRENCY_UUID = "00000000-0000-0000-0000-000000000900";
export const EMPLOYEE_UUID = "00000000-0000-0000-0000-000000007501";
export const ATTENDANCE_UUID = "00000000-0000-0000-0000-000000007601";
export const LEAVE_BALANCE_UUID = "00000000-0000-0000-0000-000000007701";
export const LEAVE_REQUEST_UUID = "00000000-0000-0000-0000-000000007702";
export const SALARY_UUID = "00000000-0000-0000-0000-000000007901";
export const PAYROLL_RUN_UUID = "00000000-0000-0000-0000-000000007801";
export const PAYSLIP_UUID = "00000000-0000-0000-0000-000000008001";
export const JE_UUID = "00000000-0000-0000-0000-00000000aa99";

export function createFakeAuthorizationPermissionCheckContract(
  grantedKeys?: readonly string[],
): jest.Mocked<IAuthorizationPermissionCheckContract> {
  return {
    hasPermission: jest.fn(async ({ permissionKey }) =>
      grantedKeys ? grantedKeys.includes(permissionKey) : true,
    ),
  };
}

export function createFakeAccountingJournalPostingContract(): jest.Mocked<IAccountingJournalPostingContract> {
  return {
    createAndPostJournalEntry: jest.fn(async (_input) => ({ ok: true as const, journalEntryUuid: JE_UUID })),
  };
}

export function createFakeTransactionRunner(): ITransactionRunner {
  return {
    run: jest.fn(async (fn) => fn("fake-tx")),
  };
}

export function createFakePayrollRepository(): jest.Mocked<IPayrollRepository> {
  return {
    createEmployee: jest.fn(),
    updateEmployee: jest.fn(),
    findEmployeeByUuid: jest.fn(),
    findEmployeeById: jest.fn(),
    findEmployeeByCode: jest.fn(),
    listEmployeesByCompany: jest.fn(),
    createAttendance: jest.fn(),
    updateAttendance: jest.fn(),
    findAttendanceByUuid: jest.fn(),
    findAttendanceByEmployeeDate: jest.fn(),
    listAttendancesByCompany: jest.fn(),
    lockAttendancesByPeriod: jest.fn(),
    upsertLeaveBalance: jest.fn(),
    findLeaveBalance: jest.fn(),
    incrementLeaveBalanceUsed: jest.fn(),
    listLeaveBalancesByCompany: jest.fn(),
    createLeaveRequest: jest.fn(),
    updateLeaveRequest: jest.fn(),
    findLeaveRequestByUuid: jest.fn(),
    findOverlappingApprovedLeave: jest.fn(),
    listLeaveRequestsByCompany: jest.fn(),
    createSalaryStructure: jest.fn(),
    findOverlappingSalaryStructure: jest.fn(),
    findEffectiveSalaryStructure: jest.fn(),
    listSalaryStructuresByCompany: jest.fn(),
    createPayrollRun: jest.fn(),
    updatePayrollRun: jest.fn(),
    findPayrollRunByUuid: jest.fn(),
    findPayrollRunByNumber: jest.fn(),
    listPayrollRunsByCompany: jest.fn(),
    countUnlockedAttendancesInPeriod: jest.fn(),
    countPendingLeavesInPeriod: jest.fn(),
    replaceRunPayslips: jest.fn(),
    markRunPayslipsIssued: jest.fn(),
    findPayslipByUuid: jest.fn(),
    listPayslipsByCompany: jest.fn(),
  };
}

export function createPayrollDeps(grantedKeys?: readonly string[]) {
  return {
    repository: createFakePayrollRepository(),
    transactionRunner: createFakeTransactionRunner(),
    authorizationPermissionCheck: createFakeAuthorizationPermissionCheckContract(grantedKeys),
    accountingJournalPosting: createFakeAccountingJournalPostingContract(),
  };
}

export function buildEmployee(overrides: Partial<Employee> = {}): Employee {
  const base = new Employee(
    1n,
    EMPLOYEE_UUID,
    1n,
    COMPANY_UUID,
    DEPARTMENT_UUID,
    null,
    "EMP-001",
    "Priya Sharma",
    "priya.sharma@company.example",
    "+91-9876543210",
    "Senior Accountant",
    new Date("2027-03-01T00:00:00.000Z"),
    EmployeeStatus.OnProbation,
    null,
    null,
    null,
    null,
    "0.0000",
    "0.0000",
    null,
    "Finance Department hire (Example 75.11).",
    new Date("2027-03-01T00:00:00.000Z"),
    new Date("2027-03-01T00:00:00.000Z"),
    null,
    null,
    null,
  );
  return Object.assign(Object.create(Employee.prototype), base, overrides) as Employee;
}

export function buildAttendance(overrides: Partial<Attendance> = {}): Attendance {
  const base = new Attendance(
    10n,
    ATTENDANCE_UUID,
    1n,
    COMPANY_UUID,
    1n,
    new Date("2027-03-10T00:00:00.000Z"),
    AttendanceStatus.Present,
    new Date("2027-03-10T09:00:00.000Z"),
    new Date("2027-03-10T18:00:00.000Z"),
    "8.00",
    "1.00",
    false,
    null,
    "Regular shift with 1h overtime.",
    new Date("2027-03-10T18:05:00.000Z"),
    new Date("2027-03-10T18:05:00.000Z"),
    null,
    null,
    null,
    EMPLOYEE_UUID,
  );
  return Object.assign(Object.create(Attendance.prototype), base, overrides) as Attendance;
}

export function buildLeaveBalance(overrides: Partial<LeaveBalance> = {}): LeaveBalance {
  const base = new LeaveBalance(
    20n,
    LEAVE_BALANCE_UUID,
    1n,
    COMPANY_UUID,
    1n,
    LeaveType.Vacation,
    2027,
    "10.00",
    "0.00",
    new Date("2027-01-01T00:00:00.000Z"),
    new Date("2027-01-01T00:00:00.000Z"),
    null,
    null,
    null,
    EMPLOYEE_UUID,
  );
  return Object.assign(Object.create(LeaveBalance.prototype), base, overrides) as LeaveBalance;
}

export function buildLeaveRequest(overrides: Partial<LeaveRequest> = {}): LeaveRequest {
  const base = new LeaveRequest(
    30n,
    LEAVE_REQUEST_UUID,
    1n,
    COMPANY_UUID,
    1n,
    LeaveType.Vacation,
    true,
    new Date("2027-04-05T00:00:00.000Z"),
    new Date("2027-04-09T00:00:00.000Z"),
    "5.00",
    LeaveStatus.Requested,
    ACTOR_USER_UUID,
    null,
    null,
    null,
    "Family vacation",
    new Date("2027-03-20T00:00:00.000Z"),
    new Date("2027-03-20T00:00:00.000Z"),
    null,
    null,
    null,
    EMPLOYEE_UUID,
  );
  return Object.assign(Object.create(LeaveRequest.prototype), base, overrides) as LeaveRequest;
}

export function buildSalaryStructure(overrides: Partial<SalaryStructure> = {}): SalaryStructure {
  const base = new SalaryStructure(
    40n,
    SALARY_UUID,
    1n,
    COMPANY_UUID,
    1n,
    CURRENCY_UUID,
    "5500.0000",
    "500.0000",
    "15.0000",
    "5.0000",
    "0.0000",
    new Date("2027-01-01T00:00:00.000Z"),
    null,
    "Example 80.11 salary structure",
    new Date("2027-01-01T00:00:00.000Z"),
    new Date("2027-01-01T00:00:00.000Z"),
    null,
    null,
    null,
    EMPLOYEE_UUID,
  );
  return Object.assign(Object.create(SalaryStructure.prototype), base, overrides) as SalaryStructure;
}

export function buildPayrollRun(overrides: Partial<PayrollRun> = {}): PayrollRun {
  const base = new PayrollRun(
    50n,
    PAYROLL_RUN_UUID,
    1n,
    COMPANY_UUID,
    "PR-2027-03",
    CURRENCY_UUID,
    new Date("2027-03-01T00:00:00.000Z"),
    new Date("2027-03-31T00:00:00.000Z"),
    new Date("2027-03-31T00:00:00.000Z"),
    false,
    PayrollRunStatus.Initiated,
    "0.0000",
    "0.0000",
    "0.0000",
    ACTOR_USER_UUID,
    null,
    null,
    null,
    null,
    "March 2027 Payroll",
    new Date("2027-03-31T00:00:00.000Z"),
    new Date("2027-03-31T00:00:00.000Z"),
    null,
    null,
    null,
  );
  return Object.assign(Object.create(PayrollRun.prototype), base, overrides) as PayrollRun;
}

export function buildPayslip(overrides: Partial<Payslip> = {}): Payslip {
  const base = new Payslip(
    60n,
    PAYSLIP_UUID,
    1n,
    COMPANY_UUID,
    50n,
    1n,
    new Date("2027-03-01T00:00:00.000Z"),
    new Date("2027-03-31T00:00:00.000Z"),
    CURRENCY_UUID,
    "5500.0000",
    "500.0000",
    "6000.0000",
    "900.0000",
    "300.0000",
    "0.0000",
    "0.0000",
    "1200.0000",
    "4800.0000",
    null,
    null,
    new Date("2027-03-31T00:00:00.000Z"),
    new Date("2027-03-31T00:00:00.000Z"),
    null,
    null,
    null,
    PAYROLL_RUN_UUID,
    EMPLOYEE_UUID,
  );
  return Object.assign(Object.create(Payslip.prototype), base, overrides) as Payslip;
}
