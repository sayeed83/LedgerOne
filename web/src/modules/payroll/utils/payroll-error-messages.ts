import type { ApiError } from "@/services/api-client";

const PAYROLL_ERROR_MESSAGES: Record<string, string> = {
  AUTHZ_PERMISSION_DENIED: "You do not have permission to perform this Payroll action.",
  PAY_EMPLOYEE_NOT_FOUND: "The requested Employee could not be found.",
  PAY_EMPLOYEE_CODE_EXISTS: "An Employee with that code already exists in this company.",
  PAY_INVALID_EMPLOYEE_STATUS_TRANSITION: "That status transition is not permitted for the Employee's current status.",
  PAY_EMPLOYEE_IMMUTABLE: "Terminated Employees cannot be modified.",
  PAY_EMPLOYEE_VALIDATION_ERROR: "Please verify employee details and compensation amounts (base salary must be positive).",
  PAY_ATTENDANCE_NOT_FOUND: "The requested Attendance record could not be found.",
  PAY_ATTENDANCE_ALREADY_EXISTS: "An Attendance record already exists for that Employee on that date.",
  PAY_ATTENDANCE_LOCKED: "This Attendance record is finalized/locked for Payroll and cannot be modified.",
  PAY_ATTENDANCE_VALIDATION_ERROR: "Please verify attendance hours, clock range, and Employee status.",
  PAY_LEAVE_NOT_FOUND: "The requested Leave request could not be found.",
  PAY_LEAVE_OVERLAP: "Requested dates overlap an already Approved/Taken Leave for this Employee.",
  PAY_LEAVE_INSUFFICIENT_BALANCE: "Insufficient accrued Leave balance for this Leave type (LEV-001).",
  PAY_LEAVE_SELF_APPROVAL: "You cannot approve your own Leave request (APR-002).",
  PAY_INVALID_LEAVE_STATUS_TRANSITION: "That transition is not allowed for the Leave request's current status.",
  PAY_LEAVE_VALIDATION_ERROR: "Please verify the Leave dates, year, and Employee status.",
  PAY_SALARY_OVERLAP: "Salary structure dates overlap an existing version for this Employee (SAL-001).",
  PAY_SALARY_VALIDATION_ERROR: "Base salary must be positive and effective dates valid (Ch.79.8).",
  PAY_RUN_NOT_FOUND: "The requested Payroll Run could not be found.",
  PAY_RUN_NUMBER_EXISTS: "A Payroll Run with that number already exists in this company.",
  PAY_RUN_NOT_FINALIZED: "Finalize all Attendance records and pending Leave requests for the period first (PAY-101).",
  PAY_RUN_SELF_APPROVAL: "You cannot approve a Payroll Run that you initiated (APR-002).",
  PAY_INVALID_RUN_STATUS_TRANSITION: "That action is not allowed for the Payroll Run's current status.",
  PAY_RUN_POSTING_FAILED: "Payroll Run GL posting failed. Verify the selected accounts.",
  PAY_RUN_VALIDATION_ERROR: "Please verify the Payroll Run period and Employee salary structures.",
  PAY_PAYSLIP_NOT_FOUND: "The requested Payslip could not be found.",
  VALIDATION_ERROR: "Please check the highlighted fields and try again.",
};

export function getPayrollErrorMessage(error: ApiError | null | undefined): string | undefined {
  if (!error) return undefined;
  return PAYROLL_ERROR_MESSAGES[error.code] ?? error.message ?? "An unexpected Payroll error occurred.";
}
