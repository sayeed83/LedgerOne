import { ModuleManifest } from "../../common/types/module-manifest.interface";

export const inventoryExtManifest: ModuleManifest = {
  name: "InventoryExt",
  description: "Serial Numbers and Stock Valuation policies/layers (Ch.41, Ch.43 — ADR-044).",
  permissions: [
    { permissionKey: "inventory_ext.serial.view", moduleName: "inventory_ext", resource: "serial", action: "VIEW", description: "View Serial Numbers and movement history (Ch.41)." },
    { permissionKey: "inventory_ext.serial.manage", moduleName: "inventory_ext", resource: "serial", action: "CREATE", description: "Register and transition Serial Numbers (Ch.41)." },
    { permissionKey: "inventory_ext.valuation.view", moduleName: "inventory_ext", resource: "valuation", action: "VIEW", description: "View Stock Valuation summary and layers (Ch.43)." },
    { permissionKey: "inventory_ext.valuation.manage", moduleName: "inventory_ext", resource: "valuation", action: "APPROVE", description: "Configure Stock Valuation policy and add cost layers (Ch.43)." },
  ],
  publishes: { contracts: [], events: [] },
  consumes: { contracts: ["IAuthorizationPermissionCheckContract"], events: [] },
};

export default inventoryExtManifest;
