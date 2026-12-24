// 03_ARCHITECTURE.md Ch.6.7 module manifest for the Payroll module
// (`shared/payroll/`, mounted by module-registry.ts — ADR-036).
import { ModuleManifest } from "../../common/types/module-manifest.interface";

export const payrollManifest: ModuleManifest = {
  name: "Payroll",
  description: "Owns Employee master data, compensation structures, and payroll workflows (Part 10 — Payroll).",
  permissions: [
    {
      permissionKey: "payroll.employee.view",
      moduleName: "payroll",
      resource: "employee",
      action: "VIEW",
      description: "View or list Employees.",
    },
    {
      permissionKey: "payroll.employee.create",
      moduleName: "payroll",
      resource: "employee",
      action: "CREATE",
      description: "Create a new Employee record.",
    },
    {
      permissionKey: "payroll.employee.edit",
      moduleName: "payroll",
      resource: "employee",
      action: "EDIT",
      description: "Update Employee details, User cross-reference, and status transitions.",
    },
    {
      permissionKey: "payroll.employee.manage_compensation",
      moduleName: "payroll",
      resource: "employee",
      action: "APPROVE",
      description: "Set or update sensitive Employee compensation structures.",
    },
    {
      permissionKey: "payroll.employee.terminate",
      moduleName: "payroll",
      resource: "employee",
      action: "DELETE",
      description: "Terminate an Employee while preserving audit history.",
    },
    {
      permissionKey: "payroll.attendance.view",
      moduleName: "payroll",
      resource: "attendance",
      action: "VIEW",
      description: "View or list daily Attendance records.",
    },
    {
      permissionKey: "payroll.attendance.create",
      moduleName: "payroll",
      resource: "attendance",
      action: "CREATE",
      description: "Record daily Attendance for an Employee.",
    },
    {
      permissionKey: "payroll.attendance.edit",
      moduleName: "payroll",
      resource: "attendance",
      action: "EDIT",
      description: "Update unlocked Attendance records.",
    },
    {
      permissionKey: "payroll.attendance.lock",
      moduleName: "payroll",
      resource: "attendance",
      action: "APPROVE",
      description: "Finalize and lock Attendance records for Payroll.",
    },
    {
      permissionKey: "payroll.leave.view",
      moduleName: "payroll",
      resource: "leave",
      action: "VIEW",
      description: "View or list Leave balances and requests.",
    },
    {
      permissionKey: "payroll.leave.request",
      moduleName: "payroll",
      resource: "leave",
      action: "CREATE",
      description: "Submit a new Employee Leave request.",
    },
    {
      permissionKey: "payroll.leave.approve",
      moduleName: "payroll",
      resource: "leave",
      action: "APPROVE",
      description: "Approve, reject, or mark Taken Employee Leave requests.",
    },
    {
      permissionKey: "payroll.leave.manage_balance",
      moduleName: "payroll",
      resource: "leave",
      action: "EDIT",
      description: "Set or adjust Employee annual Leave balances.",
    },
    {
      permissionKey: "payroll.salary.view",
      moduleName: "payroll",
      resource: "salary",
      action: "VIEW",
      description: "View effective-dated Salary Structures.",
    },
    {
      permissionKey: "payroll.salary.manage",
      moduleName: "payroll",
      resource: "salary",
      action: "APPROVE",
      description: "Create new effective-dated Salary Structure versions.",
    },
    {
      permissionKey: "payroll.run.view",
      moduleName: "payroll",
      resource: "run",
      action: "VIEW",
      description: "View or list Payroll Runs.",
    },
    {
      permissionKey: "payroll.run.create",
      moduleName: "payroll",
      resource: "run",
      action: "CREATE",
      description: "Initiate, calculate, and review Payroll Runs.",
    },
    {
      permissionKey: "payroll.run.approve",
      moduleName: "payroll",
      resource: "run",
      action: "APPROVE",
      description: "Approve Reviewed Payroll Runs once time data is finalized.",
    },
    {
      permissionKey: "payroll.run.post",
      moduleName: "payroll",
      resource: "run",
      action: "APPROVE",
      description: "Post Approved Payroll Runs to GL and mark Disbursed.",
    },
    {
      permissionKey: "payroll.payslip.view",
      moduleName: "payroll",
      resource: "payslip",
      action: "VIEW",
      description: "View itemized immutable Payslips.",
    },
  ],
  publishes: {
    contracts: [],
    events: [],
  },
  consumes: {
    contracts: [
      "IAuthorizationPermissionCheckContract",
      "IAccountingJournalPostingContract",
    ],
    events: [],
  },
};

export default payrollManifest;
