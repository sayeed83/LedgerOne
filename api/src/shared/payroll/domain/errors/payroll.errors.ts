import { EmployeeStatus } from "../enums/employee-status.enum";
import { LeaveStatus } from "../enums/leave-status.enum";
import { PayrollRunStatus } from "../enums/payroll-run-status.enum";

export class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = new.target.name;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class PermissionDeniedError extends DomainError {
  constructor(userUuid: string, permissionKey: string) {
    super(`User '${userUuid}' lacks required permission '${permissionKey}'.`);
  }
}

export class EmployeeNotFoundError extends DomainError {
  constructor(employeeUuid: string) {
    super(`Employee '${employeeUuid}' was not found.`);
  }
}

export class EmployeeCodeAlreadyExistsError extends DomainError {
  constructor(companyUuid: string, employeeCode: string) {
    super(`Employee code '${employeeCode}' already exists for company '${companyUuid}'.`);
  }
}

export class EmployeeValidationError extends DomainError {
  constructor(message: string) {
    super(message);
  }
}

export class InvalidEmployeeStatusTransitionError extends DomainError {
  constructor(from: EmployeeStatus, to: EmployeeStatus) {
    super(`Cannot transition Employee from status '${from}' to '${to}'.`);
  }
}

export class EmployeeImmutableError extends DomainError {
  constructor(employeeUuid: string, status: EmployeeStatus) {
    super(`Employee '${employeeUuid}' is in terminal status '${status}' and cannot be modified.`);
  }
}

export class AttendanceNotFoundError extends DomainError {
  constructor(attendanceUuid: string) {
    super(`Attendance record '${attendanceUuid}' was not found.`);
  }
}

export class AttendanceAlreadyExistsError extends DomainError {
  constructor(employeeUuid: string, attendanceDate: string) {
    super(`Attendance for Employee '${employeeUuid}' on '${attendanceDate}' already exists (Ch.76.8).`);
  }
}

export class AttendanceLockedError extends DomainError {
  constructor(attendanceUuid: string) {
    super(`Attendance record '${attendanceUuid}' is finalized/locked for Payroll and cannot be modified (ATT-001).`);
  }
}

export class AttendanceValidationError extends DomainError {
  constructor(message: string) {
    super(message);
  }
}

export class LeaveRequestNotFoundError extends DomainError {
  constructor(leaveRequestUuid: string) {
    super(`Leave request '${leaveRequestUuid}' was not found.`);
  }
}

export class LeaveOverlapError extends DomainError {
  constructor(employeeUuid: string, startDate: string, endDate: string) {
    super(`Leave dates ${startDate} to ${endDate} overlap an existing Approved/Taken Leave for Employee '${employeeUuid}' (Ch.77.8).`);
  }
}

export class LeaveInsufficientBalanceError extends DomainError {
  constructor(leaveType: string, remaining: string, requested: string) {
    super(`Insufficient ${leaveType} Leave balance: ${remaining} day(s) remaining, ${requested} day(s) requested (LEV-001).`);
  }
}

export class LeaveSelfApprovalError extends DomainError {
  constructor(leaveRequestUuid: string) {
    super(`Caller cannot approve their own Leave request '${leaveRequestUuid}' (Ch.77.18, APR-002).`);
  }
}

export class InvalidLeaveStatusTransitionError extends DomainError {
  constructor(from: LeaveStatus, to: LeaveStatus) {
    super(`Cannot transition Leave request from status '${from}' to '${to}'.`);
  }
}

export class LeaveValidationError extends DomainError {
  constructor(message: string) {
    super(message);
  }
}

export class SalaryOverlapError extends DomainError {
  constructor(employeeUuid: string) {
    super(`Salary structure effective dates overlap an existing version for Employee '${employeeUuid}' (SAL-001).`);
  }
}

export class SalaryValidationError extends DomainError {
  constructor(message: string) {
    super(message);
  }
}

export class PayrollRunNotFoundError extends DomainError {
  constructor(payrollRunUuid: string) {
    super(`Payroll run '${payrollRunUuid}' was not found.`);
  }
}

export class PayrollRunNumberExistsError extends DomainError {
  constructor(companyUuid: string, runNumber: string) {
    super(`Payroll run number '${runNumber}' already exists for company '${companyUuid}'.`);
  }
}

export class PayrollRunNotFinalizedError extends DomainError {
  constructor(message: string) {
    super(message);
  }
}

export class PayrollRunSelfApprovalError extends DomainError {
  constructor(payrollRunUuid: string) {
    super(`Caller cannot approve Payroll run '${payrollRunUuid}' that they initiated (Ch.78.18, APR-002).`);
  }
}

export class InvalidPayrollRunStatusTransitionError extends DomainError {
  constructor(from: PayrollRunStatus, to: PayrollRunStatus) {
    super(`Cannot transition Payroll run from status '${from}' to '${to}'.`);
  }
}

export class PayrollRunPostingFailedError extends DomainError {
  constructor(reason: string) {
    super(`Payroll run GL posting failed: ${reason}`);
  }
}

export class PayrollRunValidationError extends DomainError {
  constructor(message: string) {
    super(message);
  }
}

export class PayslipNotFoundError extends DomainError {
  constructor(payslipUuid: string) {
    super(`Payslip '${payslipUuid}' was not found.`);
  }
}
