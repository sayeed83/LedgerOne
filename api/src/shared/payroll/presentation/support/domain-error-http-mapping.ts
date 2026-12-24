import {
  AttendanceAlreadyExistsError,
  AttendanceLockedError,
  AttendanceNotFoundError,
  AttendanceValidationError,
  DomainError,
  EmployeeCodeAlreadyExistsError,
  EmployeeImmutableError,
  EmployeeNotFoundError,
  EmployeeValidationError,
  InvalidEmployeeStatusTransitionError,
  InvalidLeaveStatusTransitionError,
  InvalidPayrollRunStatusTransitionError,
  LeaveInsufficientBalanceError,
  LeaveOverlapError,
  LeaveRequestNotFoundError,
  LeaveSelfApprovalError,
  LeaveValidationError,
  PayrollRunNotFinalizedError,
  PayrollRunNotFoundError,
  PayrollRunNumberExistsError,
  PayrollRunPostingFailedError,
  PayrollRunSelfApprovalError,
  PayrollRunValidationError,
  PayslipNotFoundError,
  PermissionDeniedError,
  SalaryOverlapError,
  SalaryValidationError,
} from "../../business/payroll-errors";

export interface HttpErrorMapping {
  status: number;
  code: string;
}

export function mapDomainErrorToHttp(error: DomainError): HttpErrorMapping {
  if (error instanceof PermissionDeniedError) return { status: 403, code: "AUTHZ_PERMISSION_DENIED" };
  if (error instanceof EmployeeNotFoundError) return { status: 404, code: "PAY_EMPLOYEE_NOT_FOUND" };
  if (error instanceof EmployeeCodeAlreadyExistsError) return { status: 409, code: "PAY_EMPLOYEE_CODE_EXISTS" };
  if (error instanceof InvalidEmployeeStatusTransitionError) return { status: 409, code: "PAY_INVALID_EMPLOYEE_STATUS_TRANSITION" };
  if (error instanceof EmployeeImmutableError) return { status: 409, code: "PAY_EMPLOYEE_IMMUTABLE" };
  if (error instanceof EmployeeValidationError) return { status: 422, code: "PAY_EMPLOYEE_VALIDATION_ERROR" };
  if (error instanceof AttendanceNotFoundError) return { status: 404, code: "PAY_ATTENDANCE_NOT_FOUND" };
  if (error instanceof AttendanceAlreadyExistsError) return { status: 409, code: "PAY_ATTENDANCE_ALREADY_EXISTS" };
  if (error instanceof AttendanceLockedError) return { status: 409, code: "PAY_ATTENDANCE_LOCKED" };
  if (error instanceof AttendanceValidationError) return { status: 422, code: "PAY_ATTENDANCE_VALIDATION_ERROR" };
  if (error instanceof LeaveRequestNotFoundError) return { status: 404, code: "PAY_LEAVE_NOT_FOUND" };
  if (error instanceof LeaveOverlapError) return { status: 409, code: "PAY_LEAVE_OVERLAP" };
  if (error instanceof LeaveInsufficientBalanceError) return { status: 409, code: "PAY_LEAVE_INSUFFICIENT_BALANCE" };
  if (error instanceof LeaveSelfApprovalError) return { status: 403, code: "PAY_LEAVE_SELF_APPROVAL" };
  if (error instanceof InvalidLeaveStatusTransitionError) return { status: 409, code: "PAY_INVALID_LEAVE_STATUS_TRANSITION" };
  if (error instanceof LeaveValidationError) return { status: 422, code: "PAY_LEAVE_VALIDATION_ERROR" };
  if (error instanceof SalaryOverlapError) return { status: 409, code: "PAY_SALARY_OVERLAP" };
  if (error instanceof SalaryValidationError) return { status: 422, code: "PAY_SALARY_VALIDATION_ERROR" };
  if (error instanceof PayrollRunNotFoundError) return { status: 404, code: "PAY_RUN_NOT_FOUND" };
  if (error instanceof PayrollRunNumberExistsError) return { status: 409, code: "PAY_RUN_NUMBER_EXISTS" };
  if (error instanceof PayrollRunNotFinalizedError) return { status: 409, code: "PAY_RUN_NOT_FINALIZED" };
  if (error instanceof PayrollRunSelfApprovalError) return { status: 403, code: "PAY_RUN_SELF_APPROVAL" };
  if (error instanceof InvalidPayrollRunStatusTransitionError) return { status: 409, code: "PAY_INVALID_RUN_STATUS_TRANSITION" };
  if (error instanceof PayrollRunPostingFailedError) return { status: 422, code: "PAY_RUN_POSTING_FAILED" };
  if (error instanceof PayrollRunValidationError) return { status: 422, code: "PAY_RUN_VALIDATION_ERROR" };
  if (error instanceof PayslipNotFoundError) return { status: 404, code: "PAY_PAYSLIP_NOT_FOUND" };
  return { status: 422, code: "PAY_DOMAIN_ERROR" };
}
