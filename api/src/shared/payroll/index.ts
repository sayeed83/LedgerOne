import { Router } from "express";
import { createPermissionMiddleware } from "../../common/middleware/permission.middleware";
import { EMPLOYEE_PERMISSIONS } from "./business/employee-authorization";
import { ATTENDANCE_PERMISSIONS } from "./business/attendance-authorization";
import { LEAVE_PERMISSIONS } from "./business/leave-authorization";
import { PAYROLL_RUN_PERMISSIONS } from "./business/payroll-run-authorization";
import { PayrollDependencies, createPayrollDependencies } from "./business/payroll.composition";
import {
  approvePayrollRunController,
  calculatePayrollRunController,
  createPayrollRunController,
  createSalaryStructureController,
  disbursePayrollRunController,
  getPayrollRunController,
  getPayslipController,
  listPayrollRunsController,
  listPayslipsController,
  listSalaryStructuresController,
  postPayrollRunController,
  reviewPayrollRunController,
} from "./presentation/controllers/v1/payroll-run.controller";
import {
  approveLeaveRequestController,
  createLeaveRequestController,
  getLeaveRequestController,
  listLeaveBalancesController,
  listLeaveRequestsController,
  markLeaveTakenController,
  rejectLeaveRequestController,
  setLeaveBalanceController,
} from "./presentation/controllers/v1/leave.controller";
import {
  createAttendanceController,
  getAttendanceController,
  listAttendancesController,
  lockAttendanceController,
  lockAttendancePeriodController,
  updateAttendanceController,
} from "./presentation/controllers/v1/attendance.controller";
import {
  confirmEmployeeController,
  createEmployeeController,
  getEmployeeController,
  linkEmployeeUserController,
  listEmployeesController,
  placeEmployeeOnLeaveController,
  returnEmployeeFromLeaveController,
  terminateEmployeeController,
  updateEmployeeCompensationController,
  updateEmployeeController,
} from "./presentation/controllers/v1/employee.controller";

/** Resource-named router for Employees (Ch.75, ADR-036 — mounted at `/api/v1/employees`). No DELETE route (EMP-003). */
export function createEmployeeRouter(deps: PayrollDependencies): Router {
  const router = Router();
  const checker = deps.authorizationPermissionCheck;

  router.get("/", createPermissionMiddleware(EMPLOYEE_PERMISSIONS.view, checker), listEmployeesController(deps));
  router.post("/", createPermissionMiddleware(EMPLOYEE_PERMISSIONS.create, checker), createEmployeeController(deps));
  router.get("/:employeeUuid", createPermissionMiddleware(EMPLOYEE_PERMISSIONS.view, checker), getEmployeeController(deps));
  router.put("/:employeeUuid", createPermissionMiddleware(EMPLOYEE_PERMISSIONS.edit, checker), updateEmployeeController(deps));
  router.put("/:employeeUuid/compensation", createPermissionMiddleware(EMPLOYEE_PERMISSIONS.manageCompensation, checker), updateEmployeeCompensationController(deps));
  router.put("/:employeeUuid/link-user", createPermissionMiddleware(EMPLOYEE_PERMISSIONS.edit, checker), linkEmployeeUserController(deps));
  router.post("/:employeeUuid/confirm", createPermissionMiddleware(EMPLOYEE_PERMISSIONS.edit, checker), confirmEmployeeController(deps));
  router.post("/:employeeUuid/leave", createPermissionMiddleware(EMPLOYEE_PERMISSIONS.edit, checker), placeEmployeeOnLeaveController(deps));
  router.post("/:employeeUuid/return", createPermissionMiddleware(EMPLOYEE_PERMISSIONS.edit, checker), returnEmployeeFromLeaveController(deps));
  router.post("/:employeeUuid/terminate", createPermissionMiddleware(EMPLOYEE_PERMISSIONS.terminate, checker), terminateEmployeeController(deps));

  return router;
}

export function createDefaultEmployeeRouter(): Router {
  return createEmployeeRouter(createPayrollDependencies());
}

/** Resource-named router for Attendance (Ch.76, ADR-037 — mounted at `/api/v1/attendances`). Static `/lock-period` precedes `/:attendanceUuid`. */
export function createAttendanceRouter(deps: PayrollDependencies): Router {
  const router = Router();
  const checker = deps.authorizationPermissionCheck;

  router.get("/", createPermissionMiddleware(ATTENDANCE_PERMISSIONS.view, checker), listAttendancesController(deps));
  router.post("/", createPermissionMiddleware(ATTENDANCE_PERMISSIONS.create, checker), createAttendanceController(deps));
  router.post("/lock-period", createPermissionMiddleware(ATTENDANCE_PERMISSIONS.lock, checker), lockAttendancePeriodController(deps));
  router.get("/:attendanceUuid", createPermissionMiddleware(ATTENDANCE_PERMISSIONS.view, checker), getAttendanceController(deps));
  router.put("/:attendanceUuid", createPermissionMiddleware(ATTENDANCE_PERMISSIONS.edit, checker), updateAttendanceController(deps));
  router.post("/:attendanceUuid/lock", createPermissionMiddleware(ATTENDANCE_PERMISSIONS.lock, checker), lockAttendanceController(deps));

  return router;
}

export function createDefaultAttendanceRouter(): Router {
  return createAttendanceRouter(createPayrollDependencies());
}

/** Resource-named router for Leave (Ch.77, ADR-038 — mounted at `/api/v1/leaves`). Static `/balances` precedes `/:leaveRequestUuid`. */
export function createLeaveRouter(deps: PayrollDependencies): Router {
  const router = Router();
  const checker = deps.authorizationPermissionCheck;

  router.get("/balances", createPermissionMiddleware(LEAVE_PERMISSIONS.view, checker), listLeaveBalancesController(deps));
  router.put("/balances", createPermissionMiddleware(LEAVE_PERMISSIONS.manageBalance, checker), setLeaveBalanceController(deps));
  router.get("/", createPermissionMiddleware(LEAVE_PERMISSIONS.view, checker), listLeaveRequestsController(deps));
  router.post("/", createPermissionMiddleware(LEAVE_PERMISSIONS.request, checker), createLeaveRequestController(deps));
  router.get("/:leaveRequestUuid", createPermissionMiddleware(LEAVE_PERMISSIONS.view, checker), getLeaveRequestController(deps));
  router.post("/:leaveRequestUuid/approve", createPermissionMiddleware(LEAVE_PERMISSIONS.approve, checker), approveLeaveRequestController(deps));
  router.post("/:leaveRequestUuid/reject", createPermissionMiddleware(LEAVE_PERMISSIONS.approve, checker), rejectLeaveRequestController(deps));
  router.post("/:leaveRequestUuid/taken", createPermissionMiddleware(LEAVE_PERMISSIONS.approve, checker), markLeaveTakenController(deps));

  return router;
}

export function createDefaultLeaveRouter(): Router {
  return createLeaveRouter(createPayrollDependencies());
}

/** Resource-named router for Salary Structures (Ch.79, ADR-039 — mounted at `/api/v1/salary-structures`). */
export function createSalaryStructureRouter(deps: PayrollDependencies): Router {
  const router = Router();
  const checker = deps.authorizationPermissionCheck;

  router.get("/", createPermissionMiddleware(PAYROLL_RUN_PERMISSIONS.salaryView, checker), listSalaryStructuresController(deps));
  router.post("/", createPermissionMiddleware(PAYROLL_RUN_PERMISSIONS.salaryManage, checker), createSalaryStructureController(deps));

  return router;
}

export function createDefaultSalaryStructureRouter(): Router {
  return createSalaryStructureRouter(createPayrollDependencies());
}

/** Resource-named router for Payroll Runs (Ch.78, ADR-039 — mounted at `/api/v1/payroll-runs`). */
export function createPayrollRunRouter(deps: PayrollDependencies): Router {
  const router = Router();
  const checker = deps.authorizationPermissionCheck;

  router.get("/", createPermissionMiddleware(PAYROLL_RUN_PERMISSIONS.runView, checker), listPayrollRunsController(deps));
  router.post("/", createPermissionMiddleware(PAYROLL_RUN_PERMISSIONS.runCreate, checker), createPayrollRunController(deps));
  router.get("/:payrollRunUuid", createPermissionMiddleware(PAYROLL_RUN_PERMISSIONS.runView, checker), getPayrollRunController(deps));
  router.post("/:payrollRunUuid/calculate", createPermissionMiddleware(PAYROLL_RUN_PERMISSIONS.runCreate, checker), calculatePayrollRunController(deps));
  router.post("/:payrollRunUuid/review", createPermissionMiddleware(PAYROLL_RUN_PERMISSIONS.runCreate, checker), reviewPayrollRunController(deps));
  router.post("/:payrollRunUuid/approve", createPermissionMiddleware(PAYROLL_RUN_PERMISSIONS.runApprove, checker), approvePayrollRunController(deps));
  router.post("/:payrollRunUuid/post", createPermissionMiddleware(PAYROLL_RUN_PERMISSIONS.runPost, checker), postPayrollRunController(deps));
  router.post("/:payrollRunUuid/disburse", createPermissionMiddleware(PAYROLL_RUN_PERMISSIONS.runPost, checker), disbursePayrollRunController(deps));

  return router;
}

export function createDefaultPayrollRunRouter(): Router {
  return createPayrollRunRouter(createPayrollDependencies());
}

/** Resource-named router for Payslips (Ch.80, ADR-039 — mounted at `/api/v1/payslips`). Read-only / immutable (PSL-003). */
export function createPayslipRouter(deps: PayrollDependencies): Router {
  const router = Router();
  const checker = deps.authorizationPermissionCheck;

  router.get("/", createPermissionMiddleware(PAYROLL_RUN_PERMISSIONS.payslipView, checker), listPayslipsController(deps));
  router.get("/:payslipUuid", createPermissionMiddleware(PAYROLL_RUN_PERMISSIONS.payslipView, checker), getPayslipController(deps));

  return router;
}

export function createDefaultPayslipRouter(): Router {
  return createPayslipRouter(createPayrollDependencies());
}
