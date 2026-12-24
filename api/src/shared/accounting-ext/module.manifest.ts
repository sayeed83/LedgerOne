import { ModuleManifest } from "../../common/types/module-manifest.interface";

export const accountingExtManifest: ModuleManifest = {
  name: "AccountingExt",
  description: "Voucher Types, Posting Rules, Vouchers, Cash Flow, Cost Centers, Budgets, Multi-Currency Revaluations, and Financial Closings (Ch.21-23, 27-30, 32 — ADR-043).",
  permissions: [
    { permissionKey: "accounting_ext.voucher.manage", moduleName: "accounting_ext", resource: "voucher", action: "CREATE", description: "Manage Voucher Types, Posting Rules, and Vouchers (Ch.21-23)." },
    { permissionKey: "accounting_ext.cost_center.manage", moduleName: "accounting_ext", resource: "cost_center", action: "CREATE", description: "Manage hierarchical Cost Centers (Ch.28)." },
    { permissionKey: "accounting_ext.budget.manage", moduleName: "accounting_ext", resource: "budget", action: "CREATE", description: "Manage Budgets and Budget Lines (Ch.29)." },
    { permissionKey: "accounting_ext.currency.revalue", moduleName: "accounting_ext", resource: "currency", action: "APPROVE", description: "Run Multi-Currency period-end FX revaluations (Ch.30)." },
    { permissionKey: "accounting_ext.closing.manage", moduleName: "accounting_ext", resource: "closing", action: "APPROVE", description: "Manage Financial Closing checklists and close periods (Ch.32)." },
    { permissionKey: "accounting_ext.cash_flow.view", moduleName: "accounting_ext", resource: "cash_flow", action: "VIEW", description: "View Cash Flow statement (Ch.27)." },
  ],
  publishes: { contracts: [], events: [] },
  consumes: { contracts: ["IAuthorizationPermissionCheckContract"], events: [] },
};

export default accountingExtManifest;
