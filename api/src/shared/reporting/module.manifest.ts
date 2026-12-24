// 03_ARCHITECTURE.md Ch.6.7 module manifest for the Reporting module
// (`shared/reporting/`, mounted by module-registry.ts — ADR-040).
import { ModuleManifest } from "../../common/types/module-manifest.interface";

export const reportingManifest: ModuleManifest = {
  name: "Reporting",
  description:
    "Read-only cross-module Financial & Operational Reports, Dashboards, and KPIs (Part 11 — Reporting, Ch.81–84).",
  permissions: [
    {
      permissionKey: "reporting.report.view",
      moduleName: "reporting",
      resource: "report",
      action: "VIEW",
      description: "View Financial Overview and Operational Reports.",
    },
    {
      permissionKey: "reporting.dashboard.view",
      moduleName: "reporting",
      resource: "dashboard",
      action: "VIEW",
      description: "View role-scoped Dashboards and live Executive Dashboard widgets.",
    },
    {
      permissionKey: "reporting.dashboard.manage",
      moduleName: "reporting",
      resource: "dashboard",
      action: "EDIT",
      description: "Create and update role-scoped Dashboard configurations.",
    },
    {
      permissionKey: "reporting.kpi.view",
      moduleName: "reporting",
      resource: "kpi",
      action: "VIEW",
      description: "View KPI definitions and live calculated values.",
    },
    {
      permissionKey: "reporting.kpi.manage",
      moduleName: "reporting",
      resource: "kpi",
      action: "APPROVE",
      description: "Create and update KPI definitions and target thresholds.",
    },
  ],
  publishes: {
    contracts: [],
    events: [],
  },
  consumes: {
    contracts: ["IAuthorizationPermissionCheckContract"],
    events: [],
  },
};

export default reportingManifest;
