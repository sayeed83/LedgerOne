// Development seed (04_FOLDER_STRUCTURE.md Ch.11.3) — a handful of standard
// Roles (00_BUSINESS_RULES.md Ch.11) under the dev fixture Tenant created by
// `organization.seed.ts` (runs first — alphabetically before this file in
// the same directory, per `scripts/db/run-seeds.ts`). Goes through the
// Business layer's `createRole` use case, never Prisma directly
// (05_CODING_STANDARDS.md Ch.9.5) — idempotent via `findRoleByName`, safe to
// re-run.
//
// Also grants the approved Price List permissions (shared/sales/
// permission-matrix.md, ADR-009 §5) to the dev Tenant's standard Roles via
// the existing `assignPermission` use case, skipping grants that already
// exist so re-runs never duplicate. The permissions themselves are registered
// by the platform permissions seed, which `run-seeds.ts` runs before every
// development seed. Development only — real Tenants receive no standard Roles
// or grants (ADR-009 §6). Administrator receives no Price List grant and
// Viewer none (ADR-009 §5/§7).
import { createOrganizationDependencies } from "../../../shared/organization/business/organization.composition";
import { TenantStatus } from "../../../shared/organization/domain/enums/tenant-status.enum";
import { createAuthorizationDependencies } from "../../../shared/authorization/business/authorization.composition";
import { createRole } from "../../../shared/authorization/business/create-role.service";
import { assignPermission, AssignPermissionDeps } from "../../../shared/authorization/business/assign-permission.service";

const DEV_TENANT_EMAIL = "dev-fixture@ledgerone.local";

const ROLES = [
  { name: "Administrator", description: "Full access across all modules.", isSystemRole: true },
  { name: "Accountant", description: "Manages accounting master data and journal entries.", isSystemRole: true },
  { name: "Viewer", description: "Read-only access.", isSystemRole: true },
  { name: "Sales Manager", description: "Manages Price Lists and Customer Price List assignment.", isSystemRole: true },
  { name: "Purchase Manager", description: "Manages Vendors and procurement workflows.", isSystemRole: true },
  { name: "HR Manager", description: "Manages Employees and payroll workflows.", isSystemRole: true },
];

/** Approved Price List grants per standard Role (shared/sales/permission-matrix.md). Roles not listed receive none. */
export const PRICE_LIST_GRANTS: Readonly<Record<string, readonly string[]>> = {
  "Sales Manager": [
    "sales.price_list.view",
    "sales.price_list.create",
    "sales.price_list.edit",
    "sales.price_list_line.create",
    "sales.price_list_line.edit",
    "sales.price_list_line.delete",
    "sales.price_list_line.replace",
    "sales.customer.assign_price_list",
    "sales.quotation.view",
    "sales.quotation.create",
    "sales.quotation.edit",
    "sales.quotation.send",
    "sales.quotation.respond",
    "sales.quotation.override_price",
    "sales.sales_order.view",
    "sales.sales_order.create",
    "sales.sales_order.edit",
    "sales.sales_order.confirm",
    "sales.sales_order.cancel",
    "sales.sales_order.override_credit",
    "sales.delivery.view",
    "sales.delivery.create",
    "sales.delivery.dispatch",
    "sales.delivery.complete",
    "sales.invoice.view",
    "sales.invoice.create",
    "sales.invoice.post",
    "sales.credit_note.view",
    "sales.credit_note.create",
    "sales.credit_note.post",
    "sales.credit_note.apply",
    "sales.sales_return.view",
    "sales.sales_return.create",
    "sales.sales_return.approve",
    "sales.sales_return.receive",
    "sales.sales_return.inspect",
    "sales.sales_return.complete",
    "sales.collection.view",
    "sales.collection.create",
    "sales.collection.allocate",
  ],
  Accountant: [
    "sales.price_list.view",
    "sales.quotation.view",
    "sales.sales_order.view",
    "sales.delivery.view",
    "sales.invoice.view",
    "sales.invoice.post",
    "sales.credit_note.view",
    "sales.credit_note.post",
    "sales.credit_note.apply",
    "sales.sales_return.view",
    "sales.sales_return.complete",
    "sales.collection.view",
    "sales.collection.create",
    "sales.collection.allocate",
  ],
};

/** Approved Purchase grants per standard Role (shared/purchase/permission-matrix.md, ADR-017). */
export const PURCHASE_GRANTS: Readonly<Record<string, readonly string[]>> = {
  "Purchase Manager": [
    "purchase.vendor.view",
    "purchase.vendor.create",
    "purchase.vendor.edit",
    "purchase.vendor.qualify",
    "purchase.vendor.edit_banking",
    "purchase.purchase_request.view",
    "purchase.purchase_request.create",
    "purchase.purchase_request.edit",
    "purchase.purchase_request.submit",
    "purchase.purchase_request.approve",
    "purchase.purchase_order.view",
    "purchase.purchase_order.create",
    "purchase.purchase_order.edit",
    "purchase.purchase_order.confirm",
    "purchase.purchase_order.cancel",
    "purchase.goods_receipt.view",
    "purchase.goods_receipt.create",
    "purchase.goods_receipt.inspect",
    "purchase.goods_receipt.accept",
    "purchase.purchase_invoice.view",
    "purchase.purchase_invoice.create",
    "purchase.purchase_invoice.match",
    "purchase.purchase_invoice.post",
    "purchase.debit_note.view",
    "purchase.debit_note.create",
    "purchase.debit_note.post",
    "purchase.debit_note.apply",
    "purchase.purchase_return.view",
    "purchase.purchase_return.create",
    "purchase.purchase_return.ship",
    "purchase.purchase_return.complete",
  ],
  Accountant: [
    "purchase.vendor.view",
    "purchase.purchase_request.view",
    "purchase.purchase_order.view",
    "purchase.goods_receipt.view",
    "purchase.purchase_invoice.view",
    "purchase.purchase_invoice.match",
    "purchase.purchase_invoice.post",
    "purchase.debit_note.view",
    "purchase.debit_note.post",
    "purchase.debit_note.apply",
    "purchase.purchase_return.view",
    "purchase.purchase_return.complete",
  ],
};

/** Approved Banking grants per standard Role (shared/banking/permission-matrix.md, ADR-024). */
export const BANKING_GRANTS: Readonly<Record<string, readonly string[]>> = {
  Accountant: [
    "banking.bank_account.view",
    "banking.bank_account.create",
    "banking.bank_account.edit",
    "banking.bank_account.deactivate",
    "banking.receipt.view",
    "banking.receipt.create",
    "banking.receipt.post",
    "banking.payment.view",
    "banking.payment.create",
    "banking.payment.submit",
    "banking.payment.approve",
    "banking.payment.post",
    "banking.reconciliation.view",
    "banking.reconciliation.create",
    "banking.reconciliation.match",
    "banking.reconciliation.complete",
    "banking.cheque.view",
    "banking.cheque.create",
    "banking.cheque.clear",
    "banking.cheque.bounce",
    "banking.cheque.cancel",
  ],
};

/** Approved CRM grants per standard Role (shared/crm/permission-matrix.md, ADR-032). */
export const CRM_GRANTS: Readonly<Record<string, readonly string[]>> = {
  "Sales Manager": [
    "crm.lead.view",
    "crm.lead.create",
    "crm.lead.edit",
    "crm.lead.qualify",
    "crm.lead.convert",
    "crm.opportunity.view",
    "crm.opportunity.create",
    "crm.opportunity.edit",
    "crm.opportunity.stage",
    "crm.opportunity.close",
    "crm.activity.view",
    "crm.activity.create",
    "crm.activity.edit",
    "crm.activity.complete",
    "crm.customer.view",
    "crm.customer.create",
    "crm.customer.edit",
    "crm.customer.assign_owner",
  ],
};

/** Approved Payroll grants per standard Role (shared/payroll/permission-matrix.md, ADR-036). */
export const PAYROLL_GRANTS: Readonly<Record<string, readonly string[]>> = {
  "HR Manager": [
    "payroll.employee.view",
    "payroll.employee.create",
    "payroll.employee.edit",
    "payroll.employee.manage_compensation",
    "payroll.employee.terminate",
    "payroll.attendance.view",
    "payroll.attendance.create",
    "payroll.attendance.edit",
    "payroll.attendance.lock",
    "payroll.leave.view",
    "payroll.leave.request",
    "payroll.leave.approve",
    "payroll.leave.manage_balance",
    "payroll.salary.view",
    "payroll.salary.manage",
    "payroll.run.view",
    "payroll.run.create",
    "payroll.run.approve",
    "payroll.run.post",
    "payroll.payslip.view",
  ],
  Accountant: [
    "payroll.employee.view",
    "payroll.attendance.view",
    "payroll.leave.view",
    "payroll.salary.view",
    "payroll.run.view",
    "payroll.run.post",
    "payroll.payslip.view",
  ],
};

/** Approved Reporting grants per standard Role (shared/reporting/permission-matrix.md, ADR-040). */
export const REPORTING_GRANTS: Readonly<Record<string, readonly string[]>> = {
  Accountant: [
    "reporting.report.view",
    "reporting.dashboard.view",
    "reporting.dashboard.manage",
    "reporting.kpi.view",
    "reporting.kpi.manage",
  ],
  "Sales Manager": [
    "reporting.report.view",
    "reporting.dashboard.view",
    "reporting.kpi.view",
  ],
  "Purchase Manager": [
    "reporting.report.view",
    "reporting.dashboard.view",
    "reporting.kpi.view",
  ],
  "HR Manager": [
    "reporting.report.view",
    "reporting.dashboard.view",
    "reporting.kpi.view",
  ],
};

/** Approved Part 12 Platform grants per standard Role (ADR-041). */
export const PLATFORM_GRANTS: Readonly<Record<string, readonly string[]>> = {
  Administrator: [
    "audit.log.view",
    "audit.log.record",
    "notification.notification.view",
    "notification.notification.send",
    "notification.preference.manage",
    "platform.attachment.view",
    "platform.attachment.create",
    "platform.attachment.delete",
    "platform.import.view",
    "platform.import.execute",
    "platform.export.view",
    "platform.export.execute",
    "platform.integration.view",
    "platform.integration.create",
    "platform.integration.authorize",
    "platform.integration.revoke",
  ],
  Accountant: [
    "audit.log.view",
    "notification.notification.view",
    "notification.preference.manage",
    "platform.attachment.view",
    "platform.attachment.create",
    "platform.export.view",
    "platform.export.execute",
  ],
};

/** Approved Governance, AccountingExt, and InventoryExt grants (ADR-042/043/044). */
export const COMPLETION_GRANTS: Readonly<Record<string, readonly string[]>> = {
  Administrator: [
    "governance.timezone.manage",
    "governance.location.view",
    "governance.location.manage",
    "governance.approval.view",
    "governance.approval.manage",
    "governance.delegation.manage",
    "accounting_ext.voucher.manage",
    "accounting_ext.cost_center.manage",
    "accounting_ext.budget.manage",
    "accounting_ext.currency.revalue",
    "accounting_ext.closing.manage",
    "accounting_ext.cash_flow.view",
    "inventory_ext.serial.view",
    "inventory_ext.serial.manage",
    "inventory_ext.valuation.view",
    "inventory_ext.valuation.manage",
  ],
  Accountant: [
    "governance.location.view",
    "governance.approval.view",
    "accounting_ext.voucher.manage",
    "accounting_ext.cost_center.manage",
    "accounting_ext.budget.manage",
    "accounting_ext.currency.revalue",
    "accounting_ext.closing.manage",
    "accounting_ext.cash_flow.view",
    "inventory_ext.valuation.view",
  ],
};

/** Grants each listed permission to the named Role in the Tenant, skipping grants it already holds (idempotent). Returns the keys newly granted. */
export async function grantRolePermissions(
  tenantId: bigint,
  roleName: string,
  permissionKeys: readonly string[],
  deps: AssignPermissionDeps,
): Promise<string[]> {
  const role = await deps.repository.findRoleByName(tenantId, roleName);
  if (!role) {
    throw new Error(`Role "${roleName}" not found under the dev Tenant — it must be seeded first.`);
  }
  const held = new Set((await deps.repository.listPermissionsForRole(tenantId, role.id)).map((p) => p.permissionKey));
  const granted: string[] = [];
  for (const permissionKey of permissionKeys) {
    if (held.has(permissionKey)) {
      continue;
    }
    await assignPermission({ tenantId, roleUuid: role.uuid, permissionKey }, deps);
    granted.push(permissionKey);
  }
  return granted;
}

export async function seed(): Promise<void> {
  const orgDeps = createOrganizationDependencies();
  const existingTenants = [
    ...(await orgDeps.repository.findTenantsByStatus(TenantStatus.Active)),
    ...(await orgDeps.repository.findTenantsByStatus(TenantStatus.Provisioning)),
  ];
  const tenant = existingTenants.find((t) => t.primaryContactEmail === DEV_TENANT_EMAIL);
  if (!tenant) {
    throw new Error("Dev fixture Tenant not found — organization.seed.ts must run first.");
  }

  const authDeps = createAuthorizationDependencies();

  for (const role of ROLES) {
    const existing = await authDeps.repository.findRoleByName(tenant.id, role.name);
    if (existing) {
      console.log(`Role "${role.name}" already exists under dev Tenant, skipping.`);
      continue;
    }
    await createRole({ tenantId: tenant.id, ...role }, authDeps);
    console.log(`Seeded role "${role.name}" under dev Tenant ${tenant.uuid}.`);
  }

  for (const [roleName, permissionKeys] of Object.entries(PRICE_LIST_GRANTS)) {
    const granted = await grantRolePermissions(tenant.id, roleName, permissionKeys, authDeps);
    console.log(`Role "${roleName}": granted ${granted.length} new Price List permission(s) under dev Tenant.`);
  }

  for (const [roleName, permissionKeys] of Object.entries(PURCHASE_GRANTS)) {
    const granted = await grantRolePermissions(tenant.id, roleName, permissionKeys, authDeps);
    console.log(`Role "${roleName}": granted ${granted.length} new Purchase permission(s) under dev Tenant.`);
  }

  for (const [roleName, permissionKeys] of Object.entries(BANKING_GRANTS)) {
    const granted = await grantRolePermissions(tenant.id, roleName, permissionKeys, authDeps);
    console.log(`Role "${roleName}": granted ${granted.length} new Banking permission(s) under dev Tenant.`);
  }

  for (const [roleName, permissionKeys] of Object.entries(CRM_GRANTS)) {
    const granted = await grantRolePermissions(tenant.id, roleName, permissionKeys, authDeps);
    console.log(`Role "${roleName}": granted ${granted.length} new CRM permission(s) under dev Tenant.`);
  }

  for (const [roleName, permissionKeys] of Object.entries(PAYROLL_GRANTS)) {
    const granted = await grantRolePermissions(tenant.id, roleName, permissionKeys, authDeps);
    console.log(`Role "${roleName}": granted ${granted.length} new Payroll permission(s) under dev Tenant.`);
  }

  for (const [roleName, permissionKeys] of Object.entries(REPORTING_GRANTS)) {
    const granted = await grantRolePermissions(tenant.id, roleName, permissionKeys, authDeps);
    console.log(`Role "${roleName}": granted ${granted.length} new Reporting permission(s) under dev Tenant.`);
  }

  for (const [roleName, permissionKeys] of Object.entries(PLATFORM_GRANTS)) {
    const granted = await grantRolePermissions(tenant.id, roleName, permissionKeys, authDeps);
    console.log(`Role "${roleName}": granted ${granted.length} new Platform permission(s) under dev Tenant.`);
  }

  for (const [roleName, permissionKeys] of Object.entries(COMPLETION_GRANTS)) {
    const granted = await grantRolePermissions(tenant.id, roleName, permissionKeys, authDeps);
    console.log(`Role "${roleName}": granted ${granted.length} new Completion permission(s) under dev Tenant.`);
  }
}
