import { ModuleManifest } from "../../common/types/module-manifest.interface";

export const governanceManifest: ModuleManifest = {
  name: "Governance",
  description: "Time Zones, Business Locations, Approval Workflows, and Delegations (Ch.8, 9, 13, 14 — ADR-042).",
  permissions: [
    { permissionKey: "governance.timezone.manage", moduleName: "governance", resource: "timezone", action: "EDIT", description: "Manage authoritative Time Zone settings (Ch.8)." },
    { permissionKey: "governance.location.view", moduleName: "governance", resource: "location", action: "VIEW", description: "View Business Locations (Ch.9)." },
    { permissionKey: "governance.location.manage", moduleName: "governance", resource: "location", action: "CREATE", description: "Create and manage Business Locations (Ch.9)." },
    { permissionKey: "governance.approval.view", moduleName: "governance", resource: "approval", action: "VIEW", description: "View Approval Workflows and submit requests (Ch.13)." },
    { permissionKey: "governance.approval.manage", moduleName: "governance", resource: "approval", action: "APPROVE", description: "Configure workflows and decide approval requests (Ch.13)." },
    { permissionKey: "governance.delegation.manage", moduleName: "governance", resource: "delegation", action: "EDIT", description: "Manage authority Delegations (Ch.14)." },
  ],
  publishes: { contracts: [], events: [] },
  consumes: { contracts: ["IAuthorizationPermissionCheckContract"], events: [] },
};

export default governanceManifest;
