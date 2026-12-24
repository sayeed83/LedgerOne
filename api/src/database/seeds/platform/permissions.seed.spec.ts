import { registerManifestPermissions } from "./permissions.seed";
import { MODULE_MANIFESTS } from "../../../module-registry";
import { ModuleManifest } from "../../../common/types/module-manifest.interface";
import { salesManifest } from "../../../shared/sales/module.manifest";
import { purchaseManifest } from "../../../shared/purchase/module.manifest";
import { bankingManifest } from "../../../shared/banking/module.manifest";
import { crmManifest } from "../../../shared/crm/module.manifest";
import { payrollManifest } from "../../../shared/payroll/module.manifest";
import { reportingManifest } from "../../../shared/reporting/module.manifest";
import { auditManifest } from "../../../shared/audit/module.manifest";
import { notificationManifest } from "../../../shared/notification/module.manifest";
import { platformManifest } from "../../../shared/platform/module.manifest";
import { governanceManifest } from "../../../shared/governance/module.manifest";
import { accountingExtManifest } from "../../../shared/accounting-ext/module.manifest";
import { inventoryExtManifest } from "../../../shared/inventory-ext/module.manifest";
import { PermissionDefinitionConflictError } from "../../../shared/authorization/domain/errors/authorization.errors";
import { PermissionAction } from "../../../shared/authorization/domain/enums/permission-action.enum";
import { Permission } from "../../../shared/authorization/domain/entities/permission.entity";
import { createFakeAuthorizationRepository } from "../../../shared/authorization/business/test-support/fixtures";

const APPROVED_PRICE_LIST_PERMISSIONS: Record<string, PermissionAction> = {
  "sales.price_list.view": PermissionAction.View,
  "sales.price_list.create": PermissionAction.Create,
  "sales.price_list.edit": PermissionAction.Edit,
  "sales.price_list_line.create": PermissionAction.Create,
  "sales.price_list_line.edit": PermissionAction.Edit,
  "sales.price_list_line.delete": PermissionAction.Delete,
  "sales.price_list_line.replace": PermissionAction.Edit,
  "sales.customer.assign_price_list": PermissionAction.Edit,
  "sales.quotation.view": PermissionAction.View,
  "sales.quotation.create": PermissionAction.Create,
  "sales.quotation.edit": PermissionAction.Edit,
  "sales.quotation.send": PermissionAction.Approve,
  "sales.quotation.respond": PermissionAction.Edit,
  "sales.quotation.override_price": PermissionAction.Edit,
  "sales.sales_order.view": PermissionAction.View,
  "sales.sales_order.create": PermissionAction.Create,
  "sales.sales_order.edit": PermissionAction.Edit,
  "sales.sales_order.confirm": PermissionAction.Approve,
  "sales.sales_order.cancel": PermissionAction.Delete,
  "sales.sales_order.override_credit": PermissionAction.Approve,
  "sales.delivery.view": PermissionAction.View,
  "sales.delivery.create": PermissionAction.Create,
  "sales.delivery.dispatch": PermissionAction.Approve,
  "sales.delivery.complete": PermissionAction.Edit,
  "sales.invoice.view": PermissionAction.View,
  "sales.invoice.create": PermissionAction.Create,
  "sales.invoice.post": PermissionAction.Approve,
  "sales.credit_note.view": PermissionAction.View,
  "sales.credit_note.create": PermissionAction.Create,
  "sales.credit_note.post": PermissionAction.Approve,
  "sales.credit_note.apply": PermissionAction.Approve,
  "sales.sales_return.view": PermissionAction.View,
  "sales.sales_return.create": PermissionAction.Create,
  "sales.sales_return.approve": PermissionAction.Approve,
  "sales.sales_return.receive": PermissionAction.Edit,
  "sales.sales_return.inspect": PermissionAction.Approve,
  "sales.sales_return.complete": PermissionAction.Approve,
  "sales.collection.view": PermissionAction.View,
  "sales.collection.create": PermissionAction.Create,
  "sales.collection.allocate": PermissionAction.Approve,
};

const APPROVED_PURCHASE_PERMISSIONS: Record<string, PermissionAction> = {
  "purchase.vendor.view": PermissionAction.View,
  "purchase.vendor.create": PermissionAction.Create,
  "purchase.vendor.edit": PermissionAction.Edit,
  "purchase.vendor.qualify": PermissionAction.Approve,
  "purchase.vendor.edit_banking": PermissionAction.Edit,
  "purchase.purchase_request.view": PermissionAction.View,
  "purchase.purchase_request.create": PermissionAction.Create,
  "purchase.purchase_request.edit": PermissionAction.Edit,
  "purchase.purchase_request.submit": PermissionAction.Edit,
  "purchase.purchase_request.approve": PermissionAction.Approve,
  "purchase.purchase_order.view": PermissionAction.View,
  "purchase.purchase_order.create": PermissionAction.Create,
  "purchase.purchase_order.edit": PermissionAction.Edit,
  "purchase.purchase_order.confirm": PermissionAction.Approve,
  "purchase.purchase_order.cancel": PermissionAction.Delete,
  "purchase.goods_receipt.view": PermissionAction.View,
  "purchase.goods_receipt.create": PermissionAction.Create,
  "purchase.goods_receipt.inspect": PermissionAction.Approve,
  "purchase.goods_receipt.accept": PermissionAction.Approve,
  "purchase.purchase_invoice.view": PermissionAction.View,
  "purchase.purchase_invoice.create": PermissionAction.Create,
  "purchase.purchase_invoice.match": PermissionAction.Edit,
  "purchase.purchase_invoice.post": PermissionAction.Approve,
  "purchase.debit_note.view": PermissionAction.View,
  "purchase.debit_note.create": PermissionAction.Create,
  "purchase.debit_note.post": PermissionAction.Approve,
  "purchase.debit_note.apply": PermissionAction.Approve,
  "purchase.purchase_return.view": PermissionAction.View,
  "purchase.purchase_return.create": PermissionAction.Create,
  "purchase.purchase_return.ship": PermissionAction.Approve,
  "purchase.purchase_return.complete": PermissionAction.Approve,
};

const APPROVED_BANKING_PERMISSIONS: Record<string, PermissionAction> = {
  "banking.bank_account.view": PermissionAction.View,
  "banking.bank_account.create": PermissionAction.Create,
  "banking.bank_account.edit": PermissionAction.Edit,
  "banking.bank_account.deactivate": PermissionAction.Delete,
  "banking.receipt.view": PermissionAction.View,
  "banking.receipt.create": PermissionAction.Create,
  "banking.receipt.post": PermissionAction.Approve,
  "banking.payment.view": PermissionAction.View,
  "banking.payment.create": PermissionAction.Create,
  "banking.payment.submit": PermissionAction.Edit,
  "banking.payment.approve": PermissionAction.Approve,
  "banking.payment.post": PermissionAction.Approve,
  "banking.reconciliation.view": PermissionAction.View,
  "banking.reconciliation.create": PermissionAction.Create,
  "banking.reconciliation.match": PermissionAction.Edit,
  "banking.reconciliation.complete": PermissionAction.Approve,
  "banking.cheque.view": PermissionAction.View,
  "banking.cheque.create": PermissionAction.Create,
  "banking.cheque.clear": PermissionAction.Edit,
  "banking.cheque.bounce": PermissionAction.Approve,
  "banking.cheque.cancel": PermissionAction.Delete,
};

const APPROVED_CRM_PERMISSIONS: Record<string, PermissionAction> = {
  "crm.lead.view": PermissionAction.View,
  "crm.lead.create": PermissionAction.Create,
  "crm.lead.edit": PermissionAction.Edit,
  "crm.lead.qualify": PermissionAction.Approve,
  "crm.lead.convert": PermissionAction.Approve,
  "crm.opportunity.view": PermissionAction.View,
  "crm.opportunity.create": PermissionAction.Create,
  "crm.opportunity.edit": PermissionAction.Edit,
  "crm.opportunity.stage": PermissionAction.Edit,
  "crm.opportunity.close": PermissionAction.Approve,
  "crm.activity.view": PermissionAction.View,
  "crm.activity.create": PermissionAction.Create,
  "crm.activity.edit": PermissionAction.Edit,
  "crm.activity.complete": PermissionAction.Approve,
  "crm.customer.view": PermissionAction.View,
  "crm.customer.create": PermissionAction.Create,
  "crm.customer.edit": PermissionAction.Edit,
  "crm.customer.assign_owner": PermissionAction.Approve,
};

const APPROVED_PAYROLL_PERMISSIONS: Record<string, PermissionAction> = {
  "payroll.employee.view": PermissionAction.View,
  "payroll.employee.create": PermissionAction.Create,
  "payroll.employee.edit": PermissionAction.Edit,
  "payroll.employee.manage_compensation": PermissionAction.Approve,
  "payroll.employee.terminate": PermissionAction.Delete,
  "payroll.attendance.view": PermissionAction.View,
  "payroll.attendance.create": PermissionAction.Create,
  "payroll.attendance.edit": PermissionAction.Edit,
  "payroll.attendance.lock": PermissionAction.Approve,
  "payroll.leave.view": PermissionAction.View,
  "payroll.leave.request": PermissionAction.Create,
  "payroll.leave.approve": PermissionAction.Approve,
  "payroll.leave.manage_balance": PermissionAction.Edit,
  "payroll.salary.view": PermissionAction.View,
  "payroll.salary.manage": PermissionAction.Approve,
  "payroll.run.view": PermissionAction.View,
  "payroll.run.create": PermissionAction.Create,
  "payroll.run.approve": PermissionAction.Approve,
  "payroll.run.post": PermissionAction.Approve,
  "payroll.payslip.view": PermissionAction.View,
};

const APPROVED_REPORTING_PERMISSIONS: Record<string, PermissionAction> = {
  "reporting.report.view": PermissionAction.View,
  "reporting.dashboard.view": PermissionAction.View,
  "reporting.dashboard.manage": PermissionAction.Edit,
  "reporting.kpi.view": PermissionAction.View,
  "reporting.kpi.manage": PermissionAction.Approve,
};

const APPROVED_AUDIT_PERMISSIONS: Record<string, PermissionAction> = {
  "audit.log.view": PermissionAction.View,
  "audit.log.record": PermissionAction.Create,
};

const APPROVED_NOTIFICATION_PERMISSIONS: Record<string, PermissionAction> = {
  "notification.notification.view": PermissionAction.View,
  "notification.notification.send": PermissionAction.Create,
  "notification.preference.manage": PermissionAction.Edit,
};

const APPROVED_PLATFORM_PERMISSIONS: Record<string, PermissionAction> = {
  "platform.attachment.view": PermissionAction.View,
  "platform.attachment.create": PermissionAction.Create,
  "platform.attachment.delete": PermissionAction.Delete,
  "platform.import.view": PermissionAction.View,
  "platform.import.execute": PermissionAction.Create,
  "platform.export.view": PermissionAction.View,
  "platform.export.execute": PermissionAction.Create,
  "platform.integration.view": PermissionAction.View,
  "platform.integration.create": PermissionAction.Create,
  "platform.integration.authorize": PermissionAction.Approve,
  "platform.integration.revoke": PermissionAction.Delete,
};

const APPROVED_COMPLETION_PERMISSIONS: Record<string, PermissionAction> = {
  "governance.timezone.manage": PermissionAction.Edit,
  "governance.location.view": PermissionAction.View,
  "governance.location.manage": PermissionAction.Create,
  "governance.approval.view": PermissionAction.View,
  "governance.approval.manage": PermissionAction.Approve,
  "governance.delegation.manage": PermissionAction.Edit,
  "accounting_ext.voucher.manage": PermissionAction.Create,
  "accounting_ext.cost_center.manage": PermissionAction.Create,
  "accounting_ext.budget.manage": PermissionAction.Create,
  "accounting_ext.currency.revalue": PermissionAction.Approve,
  "accounting_ext.closing.manage": PermissionAction.Approve,
  "accounting_ext.cash_flow.view": PermissionAction.View,
  "inventory_ext.serial.view": PermissionAction.View,
  "inventory_ext.serial.manage": PermissionAction.Create,
  "inventory_ext.valuation.view": PermissionAction.View,
  "inventory_ext.valuation.manage": PermissionAction.Approve,
};

/** An in-memory permission store behind the fake repository, so repeated runs see earlier registrations. */
function buildStatefulDeps() {
  const repository = createFakeAuthorizationRepository();
  const store = new Map<string, Permission>();
  (repository.findPermissionByKey as jest.Mock).mockImplementation(async (key: string) => store.get(key) ?? null);
  (repository.createPermission as jest.Mock).mockImplementation(async (props) => {
    const permission = new Permission(BigInt(store.size + 1), `uuid-${store.size + 1}`, props.permissionKey, props.moduleName, props.resource, props.action, props.description, new Date(), new Date(), null);
    store.set(props.permissionKey, permission);
    return permission;
  });
  return { deps: { repository }, store };
}

describe("module manifest catalog and Sales permission declaration (ADR-009 §1/§3)", () => {
  it("lists the Sales manifest in module-registry.ts's catalog", () => {
    expect(MODULE_MANIFESTS).toContain(salesManifest);
  });

  it("Sales declares exactly the eight approved permissions with the approved PRM-002 actions", () => {
    const declared = Object.fromEntries(salesManifest.permissions.map((p) => [p.permissionKey, p.action]));
    expect(declared).toEqual(APPROVED_PRICE_LIST_PERMISSIONS);
    for (const permission of salesManifest.permissions) {
      const [moduleName, resource] = permission.permissionKey.split(".");
      expect(permission.moduleName).toBe(moduleName);
      expect(permission.resource).toBe(resource);
      expect(permission.description.trim()).not.toBe("");
    }
  });

  it("no other catalogued module declares any permission yet", () => {
    for (const manifest of MODULE_MANIFESTS.filter((m) => m !== salesManifest && m !== purchaseManifest && m !== bankingManifest && m !== crmManifest && m !== payrollManifest && m !== reportingManifest && m !== auditManifest && m !== notificationManifest && m !== platformManifest && m !== governanceManifest && m !== accountingExtManifest && m !== inventoryExtManifest)) {
      expect(manifest.permissions).toEqual([]);
    }
  });

  it("Purchase declares exactly the approved Vendor permissions", () => {
    const declared = Object.fromEntries(purchaseManifest.permissions.map((p) => [p.permissionKey, p.action]));
    expect(declared).toEqual(APPROVED_PURCHASE_PERMISSIONS);
  });

  it("Banking declares exactly the approved Bank Account permissions", () => {
    const declared = Object.fromEntries(bankingManifest.permissions.map((p) => [p.permissionKey, p.action]));
    expect(declared).toEqual(APPROVED_BANKING_PERMISSIONS);
  });

  it("CRM declares exactly the approved Lead permissions", () => {
    const declared = Object.fromEntries(crmManifest.permissions.map((p) => [p.permissionKey, p.action]));
    expect(declared).toEqual(APPROVED_CRM_PERMISSIONS);
  });

  it("Payroll declares exactly the approved Employee permissions", () => {
    const declared = Object.fromEntries(payrollManifest.permissions.map((p) => [p.permissionKey, p.action]));
    expect(declared).toEqual(APPROVED_PAYROLL_PERMISSIONS);
  });

  it("Reporting declares exactly the approved Reporting permissions", () => {
    const declared = Object.fromEntries(reportingManifest.permissions.map((p) => [p.permissionKey, p.action]));
    expect(declared).toEqual(APPROVED_REPORTING_PERMISSIONS);
  });

  it("Audit, Notification, and Platform declare exactly the approved Part 12 permissions", () => {
    expect(Object.fromEntries(auditManifest.permissions.map((p) => [p.permissionKey, p.action]))).toEqual(APPROVED_AUDIT_PERMISSIONS);
    expect(Object.fromEntries(notificationManifest.permissions.map((p) => [p.permissionKey, p.action]))).toEqual(APPROVED_NOTIFICATION_PERMISSIONS);
    expect(Object.fromEntries(platformManifest.permissions.map((p) => [p.permissionKey, p.action]))).toEqual(APPROVED_PLATFORM_PERMISSIONS);
  });
});

describe("registerManifestPermissions (ADR-009 §2)", () => {
  it("registers all eight Price List permissions from the catalog", async () => {
    const { deps, store } = buildStatefulDeps();

    const registered = await registerManifestPermissions(MODULE_MANIFESTS, deps);

    const expectedKeys = [
      ...Object.keys(APPROVED_PRICE_LIST_PERMISSIONS),
      ...Object.keys(APPROVED_PURCHASE_PERMISSIONS),
      ...Object.keys(APPROVED_BANKING_PERMISSIONS),
      ...Object.keys(APPROVED_CRM_PERMISSIONS),
      ...Object.keys(APPROVED_PAYROLL_PERMISSIONS),
      ...Object.keys(APPROVED_REPORTING_PERMISSIONS),
      ...Object.keys(APPROVED_AUDIT_PERMISSIONS),
      ...Object.keys(APPROVED_NOTIFICATION_PERMISSIONS),
      ...Object.keys(APPROVED_PLATFORM_PERMISSIONS),
      ...Object.keys(APPROVED_COMPLETION_PERMISSIONS),
    ];
    expect(registered.sort()).toEqual(expectedKeys.sort());
    expect([...store.keys()].sort()).toEqual(expectedKeys.sort());
    for (const [key, action] of Object.entries({ ...APPROVED_PRICE_LIST_PERMISSIONS, ...APPROVED_PURCHASE_PERMISSIONS, ...APPROVED_BANKING_PERMISSIONS, ...APPROVED_CRM_PERMISSIONS, ...APPROVED_PAYROLL_PERMISSIONS, ...APPROVED_REPORTING_PERMISSIONS, ...APPROVED_AUDIT_PERMISSIONS, ...APPROVED_NOTIFICATION_PERMISSIONS, ...APPROVED_PLATFORM_PERMISSIONS, ...APPROVED_COMPLETION_PERMISSIONS })) {
      expect(store.get(key)?.action).toBe(action);
    }
  });

  it("is idempotent — a second run creates nothing new", async () => {
    const { deps, store } = buildStatefulDeps();
    await registerManifestPermissions(MODULE_MANIFESTS, deps);
    (deps.repository.createPermission as jest.Mock).mockClear();

    await registerManifestPermissions(MODULE_MANIFESTS, deps);

    expect(deps.repository.createPermission).not.toHaveBeenCalled();
    expect(store.size).toBe(167);
  });

  it("fails loudly on a conflicting existing definition instead of overwriting it", async () => {
    const { deps, store } = buildStatefulDeps();
    store.set(
      "sales.price_list.view",
      new Permission(99n, "uuid-99", "sales.price_list.view", "sales", "price_list", PermissionAction.View, "A different description.", new Date(), new Date(), null),
    );

    await expect(registerManifestPermissions(MODULE_MANIFESTS, deps)).rejects.toThrow(PermissionDefinitionConflictError);
    expect(store.get("sales.price_list.view")?.description).toBe("A different description.");
  });

  it("rejects a manifest declaring permissions for more than one module (PRM-001)", async () => {
    const { deps } = buildStatefulDeps();
    const [salesPermission] = salesManifest.permissions;
    if (!salesPermission) throw new Error("Sales manifest declares no permissions.");
    const mixed: ModuleManifest = {
      ...salesManifest,
      permissions: [
        salesPermission,
        { permissionKey: "inventory.product.view", moduleName: "inventory", resource: "product", action: "VIEW", description: "View a Product." },
      ],
    };

    await expect(registerManifestPermissions([mixed], deps)).rejects.toThrow(/more than one module/);
    expect(deps.repository.createPermission).not.toHaveBeenCalled();
  });
});
