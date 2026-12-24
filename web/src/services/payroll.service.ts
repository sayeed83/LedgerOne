import type {
  AttendanceResponseDto,
  CreateAttendanceDto,
  CreateEmployeeDto,
  CreateLeaveRequestDto,
  CreatePayrollRunDto,
  CreateSalaryStructureDto,
  EmployeeResponseDto,
  EmployeeStatus,
  LeaveBalanceResponseDto,
  LeaveRequestResponseDto,
  LeaveStatus,
  LinkEmployeeUserDto,
  ListAttendanceFilterDto,
  LockAttendancePeriodDto,
  PayrollRunResponseDto,
  PayrollRunStatus,
  PayslipResponseDto,
  PostPayrollRunDto,
  RejectLeaveRequestDto,
  SalaryStructureResponseDto,
  SetLeaveBalanceDto,
  TerminateEmployeeDto,
  UpdateAttendanceDto,
  UpdateEmployeeCompensationDto,
  UpdateEmployeeDto,
} from "@ledgerone/shared-types";
import { apiClient } from "./api-client";

interface Envelope<T> {
  data: T;
}

// --- Employees --- (resource-named mount at `/api/v1/employees`, ADR-036)

export async function listEmployeesByCompany(
  companyUuid: string,
  status?: EmployeeStatus,
): Promise<EmployeeResponseDto[]> {
  const response = await apiClient.get<Envelope<EmployeeResponseDto[]>>("/employees", {
    params: status ? { companyUuid, status } : { companyUuid },
  });
  return response.data.data;
}

export async function getEmployee(employeeUuid: string): Promise<EmployeeResponseDto> {
  const response = await apiClient.get<Envelope<EmployeeResponseDto>>(`/employees/${employeeUuid}`);
  return response.data.data;
}

export async function createEmployee(payload: CreateEmployeeDto): Promise<EmployeeResponseDto> {
  const response = await apiClient.post<Envelope<EmployeeResponseDto>>("/employees", payload);
  return response.data.data;
}

export async function updateEmployee(
  employeeUuid: string,
  payload: UpdateEmployeeDto,
): Promise<EmployeeResponseDto> {
  const response = await apiClient.put<Envelope<EmployeeResponseDto>>(
    `/employees/${employeeUuid}`,
    payload,
  );
  return response.data.data;
}

export async function updateEmployeeCompensation(
  employeeUuid: string,
  payload: UpdateEmployeeCompensationDto,
): Promise<EmployeeResponseDto> {
  const response = await apiClient.put<Envelope<EmployeeResponseDto>>(
    `/employees/${employeeUuid}/compensation`,
    payload,
  );
  return response.data.data;
}

export async function linkEmployeeUser(
  employeeUuid: string,
  payload: LinkEmployeeUserDto,
): Promise<EmployeeResponseDto> {
  const response = await apiClient.put<Envelope<EmployeeResponseDto>>(
    `/employees/${employeeUuid}/link-user`,
    payload,
  );
  return response.data.data;
}

export async function confirmEmployee(employeeUuid: string): Promise<EmployeeResponseDto> {
  const response = await apiClient.post<Envelope<EmployeeResponseDto>>(`/employees/${employeeUuid}/confirm`);
  return response.data.data;
}

export async function placeEmployeeOnLeave(employeeUuid: string): Promise<EmployeeResponseDto> {
  const response = await apiClient.post<Envelope<EmployeeResponseDto>>(`/employees/${employeeUuid}/leave`);
  return response.data.data;
}

export async function returnEmployeeFromLeave(employeeUuid: string): Promise<EmployeeResponseDto> {
  const response = await apiClient.post<Envelope<EmployeeResponseDto>>(`/employees/${employeeUuid}/return`);
  return response.data.data;
}

export async function terminateEmployee(
  employeeUuid: string,
  payload: TerminateEmployeeDto = {},
): Promise<EmployeeResponseDto> {
  const response = await apiClient.post<Envelope<EmployeeResponseDto>>(
    `/employees/${employeeUuid}/terminate`,
    payload,
  );
  return response.data.data;
}

// --- Attendance --- (resource-named mount at `/api/v1/attendances`, ADR-037)

export async function listAttendancesByCompany(
  companyUuid: string,
  filter: ListAttendanceFilterDto = {},
): Promise<AttendanceResponseDto[]> {
  const response = await apiClient.get<Envelope<AttendanceResponseDto[]>>("/attendances", {
    params: { companyUuid, ...filter },
  });
  return response.data.data;
}

export async function getAttendance(attendanceUuid: string): Promise<AttendanceResponseDto> {
  const response = await apiClient.get<Envelope<AttendanceResponseDto>>(`/attendances/${attendanceUuid}`);
  return response.data.data;
}

export async function createAttendance(payload: CreateAttendanceDto): Promise<AttendanceResponseDto> {
  const response = await apiClient.post<Envelope<AttendanceResponseDto>>("/attendances", payload);
  return response.data.data;
}

export async function updateAttendance(
  attendanceUuid: string,
  payload: UpdateAttendanceDto,
): Promise<AttendanceResponseDto> {
  const response = await apiClient.put<Envelope<AttendanceResponseDto>>(
    `/attendances/${attendanceUuid}`,
    payload,
  );
  return response.data.data;
}

export async function lockAttendance(attendanceUuid: string): Promise<AttendanceResponseDto> {
  const response = await apiClient.post<Envelope<AttendanceResponseDto>>(`/attendances/${attendanceUuid}/lock`);
  return response.data.data;
}

export async function lockAttendancePeriod(
  payload: LockAttendancePeriodDto,
): Promise<{ lockedCount: number }> {
  const response = await apiClient.post<Envelope<{ lockedCount: number }>>(
    "/attendances/lock-period",
    payload,
  );
  return response.data.data;
}

// --- Leave --- (resource-named mount at `/api/v1/leaves`, ADR-038)

export async function listLeaveBalancesByCompany(
  companyUuid: string,
  year?: number,
  employeeUuid?: string,
): Promise<LeaveBalanceResponseDto[]> {
  const response = await apiClient.get<Envelope<LeaveBalanceResponseDto[]>>("/leaves/balances", {
    params: { companyUuid, ...(year ? { year } : {}), ...(employeeUuid ? { employeeUuid } : {}) },
  });
  return response.data.data;
}

export async function setLeaveBalance(payload: SetLeaveBalanceDto): Promise<LeaveBalanceResponseDto> {
  const response = await apiClient.put<Envelope<LeaveBalanceResponseDto>>("/leaves/balances", payload);
  return response.data.data;
}

export async function listLeaveRequestsByCompany(
  companyUuid: string,
  status?: LeaveStatus,
  employeeUuid?: string,
): Promise<LeaveRequestResponseDto[]> {
  const response = await apiClient.get<Envelope<LeaveRequestResponseDto[]>>("/leaves", {
    params: { companyUuid, ...(status ? { status } : {}), ...(employeeUuid ? { employeeUuid } : {}) },
  });
  return response.data.data;
}

export async function getLeaveRequest(leaveRequestUuid: string): Promise<LeaveRequestResponseDto> {
  const response = await apiClient.get<Envelope<LeaveRequestResponseDto>>(`/leaves/${leaveRequestUuid}`);
  return response.data.data;
}

export async function createLeaveRequest(payload: CreateLeaveRequestDto): Promise<LeaveRequestResponseDto> {
  const response = await apiClient.post<Envelope<LeaveRequestResponseDto>>("/leaves", payload);
  return response.data.data;
}

export async function approveLeaveRequest(leaveRequestUuid: string): Promise<LeaveRequestResponseDto> {
  const response = await apiClient.post<Envelope<LeaveRequestResponseDto>>(`/leaves/${leaveRequestUuid}/approve`);
  return response.data.data;
}

export async function rejectLeaveRequest(
  leaveRequestUuid: string,
  payload: RejectLeaveRequestDto = {},
): Promise<LeaveRequestResponseDto> {
  const response = await apiClient.post<Envelope<LeaveRequestResponseDto>>(
    `/leaves/${leaveRequestUuid}/reject`,
    payload,
  );
  return response.data.data;
}

export async function markLeaveTaken(leaveRequestUuid: string): Promise<LeaveRequestResponseDto> {
  const response = await apiClient.post<Envelope<LeaveRequestResponseDto>>(`/leaves/${leaveRequestUuid}/taken`);
  return response.data.data;
}

// --- Salary Structures --- (Ch.79, `/api/v1/salary-structures`, ADR-039)

export async function listSalaryStructuresByCompany(
  companyUuid: string,
  employeeUuid?: string,
): Promise<SalaryStructureResponseDto[]> {
  const response = await apiClient.get<Envelope<SalaryStructureResponseDto[]>>("/salary-structures", {
    params: employeeUuid ? { companyUuid, employeeUuid } : { companyUuid },
  });
  return response.data.data;
}

export async function createSalaryStructure(
  payload: CreateSalaryStructureDto,
): Promise<SalaryStructureResponseDto> {
  const response = await apiClient.post<Envelope<SalaryStructureResponseDto>>("/salary-structures", payload);
  return response.data.data;
}

// --- Payroll Runs --- (Ch.78, `/api/v1/payroll-runs`, ADR-039)

export async function listPayrollRunsByCompany(
  companyUuid: string,
  status?: PayrollRunStatus,
): Promise<PayrollRunResponseDto[]> {
  const response = await apiClient.get<Envelope<PayrollRunResponseDto[]>>("/payroll-runs", {
    params: status ? { companyUuid, status } : { companyUuid },
  });
  return response.data.data;
}

export async function getPayrollRun(payrollRunUuid: string): Promise<PayrollRunResponseDto> {
  const response = await apiClient.get<Envelope<PayrollRunResponseDto>>(`/payroll-runs/${payrollRunUuid}`);
  return response.data.data;
}

export async function createPayrollRun(payload: CreatePayrollRunDto): Promise<PayrollRunResponseDto> {
  const response = await apiClient.post<Envelope<PayrollRunResponseDto>>("/payroll-runs", payload);
  return response.data.data;
}

export async function calculatePayrollRun(payrollRunUuid: string): Promise<PayrollRunResponseDto> {
  const response = await apiClient.post<Envelope<PayrollRunResponseDto>>(`/payroll-runs/${payrollRunUuid}/calculate`);
  return response.data.data;
}

export async function reviewPayrollRun(payrollRunUuid: string): Promise<PayrollRunResponseDto> {
  const response = await apiClient.post<Envelope<PayrollRunResponseDto>>(`/payroll-runs/${payrollRunUuid}/review`);
  return response.data.data;
}

export async function approvePayrollRun(payrollRunUuid: string): Promise<PayrollRunResponseDto> {
  const response = await apiClient.post<Envelope<PayrollRunResponseDto>>(`/payroll-runs/${payrollRunUuid}/approve`);
  return response.data.data;
}

export async function postPayrollRun(
  payrollRunUuid: string,
  payload: PostPayrollRunDto,
): Promise<PayrollRunResponseDto> {
  const response = await apiClient.post<Envelope<PayrollRunResponseDto>>(
    `/payroll-runs/${payrollRunUuid}/post`,
    payload,
  );
  return response.data.data;
}

export async function disbursePayrollRun(payrollRunUuid: string): Promise<PayrollRunResponseDto> {
  const response = await apiClient.post<Envelope<PayrollRunResponseDto>>(`/payroll-runs/${payrollRunUuid}/disburse`);
  return response.data.data;
}

// --- Payslips --- (Ch.80, `/api/v1/payslips`, immutable read-only, PSL-003)

export async function listPayslipsByCompany(
  companyUuid: string,
  payrollRunUuid?: string,
  employeeUuid?: string,
): Promise<PayslipResponseDto[]> {
  const response = await apiClient.get<Envelope<PayslipResponseDto[]>>("/payslips", {
    params: {
      companyUuid,
      ...(payrollRunUuid ? { payrollRunUuid } : {}),
      ...(employeeUuid ? { employeeUuid } : {}),
    },
  });
  return response.data.data;
}

export async function getPayslip(payslipUuid: string): Promise<PayslipResponseDto> {
  const response = await apiClient.get<Envelope<PayslipResponseDto>>(`/payslips/${payslipUuid}`);
  return response.data.data;
}
