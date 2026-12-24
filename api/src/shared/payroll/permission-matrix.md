# Payroll Module Permission Matrix (Part 10 — Payroll, ADR-036–ADR-039)

| Permission Key | Action | Description | Default Dev Role Grant |
|---|---|---|---|
| `payroll.employee.view` | `VIEW` | View or list Employees | `HR Manager`, `Accountant` |
| `payroll.employee.create` | `CREATE` | Create a new Employee record | `HR Manager` |
| `payroll.employee.edit` | `EDIT` | Update Employee details, link User, confirm/leave/return | `HR Manager` |
| `payroll.employee.manage_compensation` | `APPROVE` | Set or update compensation structure (Ch.75.13) | `HR Manager` |
| `payroll.employee.terminate` | `DELETE` | Terminate Employee without deletion (EMP-003) | `HR Manager` |
| `payroll.attendance.view` | `VIEW` | View or list daily Attendance records | `HR Manager`, `Accountant` |
| `payroll.attendance.create` | `CREATE` | Record daily Attendance (Ch.76.8) | `HR Manager` |
| `payroll.attendance.edit` | `EDIT` | Update unlocked Attendance records | `HR Manager` |
| `payroll.attendance.lock` | `APPROVE` | Finalize and lock Attendance for Payroll (ATT-001) | `HR Manager` |
| `payroll.leave.view` | `VIEW` | View or list Leave balances and requests | `HR Manager`, `Accountant` |
| `payroll.leave.request` | `CREATE` | Submit a new Leave request (LEV-003) | `HR Manager` |
| `payroll.leave.approve` | `APPROVE` | Approve, reject, or mark Taken Leave (LEV-001, LEV-002, APR-002) | `HR Manager` |
| `payroll.leave.manage_balance` | `EDIT` | Set or adjust annual Leave balances | `HR Manager` |
| `payroll.salary.view` | `VIEW` | View effective-dated Salary Structures | `HR Manager`, `Accountant` |
| `payroll.salary.manage` | `APPROVE` | Create Salary Structure versions (SAL-001–SAL-003) | `HR Manager` |
| `payroll.run.view` | `VIEW` | View or list Payroll Runs | `HR Manager`, `Accountant` |
| `payroll.run.create` | `CREATE` | Initiate, calculate, and review Payroll Runs | `HR Manager` |
| `payroll.run.approve` | `APPROVE` | Approve Reviewed Payroll Runs (PAY-101, APR-002) | `HR Manager` |
| `payroll.run.post` | `APPROVE` | Post Approved runs to GL and mark Disbursed (PAY-103, PAY-104) | `HR Manager`, `Accountant` |
| `payroll.payslip.view` | `VIEW` | View immutable itemized Payslips (PSL-001–PSL-003) | `HR Manager`, `Accountant` |
