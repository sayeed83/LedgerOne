# Reporting Module Permission Matrix (Part 11 — Ch.81–84, ADR-040)

| Permission Key | Action | Description | Dev Role Grants |
| --- | --- | --- | --- |
| `reporting.report.view` | `VIEW` | View Financial Overview and Operational Reports | Accountant, Sales Manager, Purchase Manager, HR Manager |
| `reporting.dashboard.view` | `VIEW` | View role-scoped Dashboards and Executive Dashboard widgets | Accountant, Sales Manager, Purchase Manager, HR Manager |
| `reporting.dashboard.manage` | `EDIT` | Create and update role-scoped Dashboard configurations | Accountant |
| `reporting.kpi.view` | `VIEW` | View KPI definitions and live calculated values | Accountant, Sales Manager, Purchase Manager, HR Manager |
| `reporting.kpi.manage` | `APPROVE` | Create and update KPI definitions and targets | Accountant |
