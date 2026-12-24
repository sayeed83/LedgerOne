import { Attendance, CreateAttendanceProps, UpdateAttendanceProps } from "../entities/attendance.entity";
import { CreateEmployeeProps, Employee, UpdateEmployeeProps } from "../entities/employee.entity";
import { LeaveBalance, UpsertLeaveBalanceProps } from "../entities/leave-balance.entity";
import { CreateLeaveRequestProps, LeaveRequest, UpdateLeaveRequestProps } from "../entities/leave-request.entity";
import { CreatePayrollRunProps, PayrollRun, UpdatePayrollRunProps } from "../entities/payroll-run.entity";
import { CreatePayslipProps, Payslip } from "../entities/payslip.entity";
import { CreateSalaryStructureProps, SalaryStructure } from "../entities/salary-structure.entity";
import { EmployeeStatus } from "../enums/employee-status.enum";
import { LeaveStatus } from "../enums/leave-status.enum";
import { LeaveType } from "../enums/leave-type.enum";
import { PayrollRunStatus } from "../enums/payroll-run-status.enum";

export type RepositoryTransaction = unknown;

export interface ListAttendanceFilter {
  employeeId?: bigint;
  fromDate?: Date;
  toDate?: Date;
}

export interface ListLeaveRequestFilter {
  employeeId?: bigint;
  status?: LeaveStatus;
}

export interface IPayrollRepository {
  createEmployee(tenantId: bigint, props: CreateEmployeeProps): Promise<Employee>;
  updateEmployee(tenantId: bigint, uuid: string, props: UpdateEmployeeProps): Promise<Employee>;
  findEmployeeByUuid(tenantId: bigint, uuid: string): Promise<Employee | null>;
  findEmployeeById(tenantId: bigint, id: bigint): Promise<Employee | null>;
  findEmployeeByCode(tenantId: bigint, companyUuid: string, employeeCode: string): Promise<Employee | null>;
  listEmployeesByCompany(tenantId: bigint, companyUuid: string, status?: EmployeeStatus): Promise<Employee[]>;

  createAttendance(tenantId: bigint, props: CreateAttendanceProps, tx?: RepositoryTransaction): Promise<Attendance>;
  updateAttendance(tenantId: bigint, uuid: string, props: UpdateAttendanceProps, tx?: RepositoryTransaction): Promise<Attendance>;
  findAttendanceByUuid(tenantId: bigint, uuid: string): Promise<Attendance | null>;
  findAttendanceByEmployeeDate(
    tenantId: bigint,
    employeeId: bigint,
    attendanceDate: Date,
    tx?: RepositoryTransaction,
  ): Promise<Attendance | null>;
  listAttendancesByCompany(
    tenantId: bigint,
    companyUuid: string,
    filter?: ListAttendanceFilter,
  ): Promise<Attendance[]>;
  lockAttendancesByPeriod(
    tenantId: bigint,
    companyUuid: string,
    fromDate: Date,
    toDate: Date,
    lockedAt: Date,
    updatedBy?: bigint | null,
  ): Promise<number>;

  upsertLeaveBalance(tenantId: bigint, props: UpsertLeaveBalanceProps, tx?: RepositoryTransaction): Promise<LeaveBalance>;
  findLeaveBalance(
    tenantId: bigint,
    employeeId: bigint,
    leaveType: LeaveType,
    year: number,
    tx?: RepositoryTransaction,
  ): Promise<LeaveBalance | null>;
  incrementLeaveBalanceUsed(
    tenantId: bigint,
    leaveBalanceId: bigint,
    daysDelta: string,
    updatedBy?: bigint | null,
    tx?: RepositoryTransaction,
  ): Promise<LeaveBalance>;
  listLeaveBalancesByCompany(
    tenantId: bigint,
    companyUuid: string,
    year?: number,
    employeeId?: bigint,
  ): Promise<LeaveBalance[]>;

  createLeaveRequest(tenantId: bigint, props: CreateLeaveRequestProps): Promise<LeaveRequest>;
  updateLeaveRequest(
    tenantId: bigint,
    uuid: string,
    props: UpdateLeaveRequestProps,
    tx?: RepositoryTransaction,
  ): Promise<LeaveRequest>;
  findLeaveRequestByUuid(tenantId: bigint, uuid: string): Promise<LeaveRequest | null>;
  findOverlappingApprovedLeave(
    tenantId: bigint,
    employeeId: bigint,
    startDate: Date,
    endDate: Date,
    excludeUuid?: string,
  ): Promise<LeaveRequest | null>;
  listLeaveRequestsByCompany(
    tenantId: bigint,
    companyUuid: string,
    filter?: ListLeaveRequestFilter,
  ): Promise<LeaveRequest[]>;

  createSalaryStructure(tenantId: bigint, props: CreateSalaryStructureProps): Promise<SalaryStructure>;
  findOverlappingSalaryStructure(
    tenantId: bigint,
    employeeId: bigint,
    effectiveFrom: Date,
    effectiveTo: Date | null,
  ): Promise<SalaryStructure | null>;
  findEffectiveSalaryStructure(
    tenantId: bigint,
    employeeId: bigint,
    asOfDate: Date,
  ): Promise<SalaryStructure | null>;
  listSalaryStructuresByCompany(
    tenantId: bigint,
    companyUuid: string,
    employeeId?: bigint,
  ): Promise<SalaryStructure[]>;

  createPayrollRun(tenantId: bigint, props: CreatePayrollRunProps): Promise<PayrollRun>;
  updatePayrollRun(
    tenantId: bigint,
    uuid: string,
    props: UpdatePayrollRunProps,
    tx?: RepositoryTransaction,
  ): Promise<PayrollRun>;
  findPayrollRunByUuid(tenantId: bigint, uuid: string): Promise<PayrollRun | null>;
  findPayrollRunByNumber(tenantId: bigint, companyUuid: string, runNumber: string): Promise<PayrollRun | null>;
  listPayrollRunsByCompany(
    tenantId: bigint,
    companyUuid: string,
    status?: PayrollRunStatus,
  ): Promise<PayrollRun[]>;
  countUnlockedAttendancesInPeriod(
    tenantId: bigint,
    companyUuid: string,
    fromDate: Date,
    toDate: Date,
  ): Promise<number>;
  countPendingLeavesInPeriod(
    tenantId: bigint,
    companyUuid: string,
    fromDate: Date,
    toDate: Date,
  ): Promise<number>;

  replaceRunPayslips(
    tenantId: bigint,
    payrollRunId: bigint,
    payslips: CreatePayslipProps[],
    tx?: RepositoryTransaction,
  ): Promise<Payslip[]>;
  markRunPayslipsIssued(
    tenantId: bigint,
    payrollRunId: bigint,
    issuedAt: Date,
    tx?: RepositoryTransaction,
  ): Promise<void>;
  findPayslipByUuid(tenantId: bigint, uuid: string): Promise<Payslip | null>;
  listPayslipsByCompany(
    tenantId: bigint,
    companyUuid: string,
    payrollRunId?: bigint,
    employeeId?: bigint,
  ): Promise<Payslip[]>;
}
