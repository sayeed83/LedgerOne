import { grantRolePermissions, BANKING_GRANTS, COMPLETION_GRANTS, CRM_GRANTS, PAYROLL_GRANTS, PLATFORM_GRANTS, PRICE_LIST_GRANTS, PURCHASE_GRANTS, REPORTING_GRANTS } from "./roles.seed";
import { auditManifest } from "../../../shared/audit/module.manifest";
import { notificationManifest } from "../../../shared/notification/module.manifest";
import { platformManifest } from "../../../shared/platform/module.manifest";
import { governanceManifest } from "../../../shared/governance/module.manifest";
import { accountingExtManifest } from "../../../shared/accounting-ext/module.manifest";
import { inventoryExtManifest } from "../../../shared/inventory-ext/module.manifest";
import { salesManifest } from "../../../shared/sales/module.manifest";
import { purchaseManifest } from "../../../shared/purchase/module.manifest";
import { bankingManifest } from "../../../shared/banking/module.manifest";
import { crmManifest } from "../../../shared/crm/module.manifest";
import { payrollManifest } from "../../../shared/payroll/module.manifest";
import { reportingManifest } from "../../../shared/reporting/module.manifest";
import { buildPermission, buildRole, createFakeAuthorizationRepository } from "../../../shared/authorization/business/test-support/fixtures";

const TENANT_ID = 1n;
const SALES_MANAGER_GRANTS = PRICE_LIST_GRANTS["Sales Manager"] ?? [];

function buildDeps(held: string[] = []) {
  const repository = createFakeAuthorizationRepository();
  const role = buildRole({ name: "Sales Manager" });
  (repository.findRoleByName as jest.Mock).mockResolvedValue(role);
  (repository.findRoleByUuid as jest.Mock).mockResolvedValue(role);
  (repository.findPermissionByKey as jest.Mock).mockImplementation(async (key: string) => buildPermission({ permissionKey: key }));
  (repository.listPermissionsForRole as jest.Mock).mockResolvedValue(held.map((key) => buildPermission({ permissionKey: key })));
  return { repository, role };
}

describe("approved Price List grants (shared/sales/permission-matrix.md, ADR-009 §5)", () => {
  it("Sales Manager receives all eight declared Price List permissions", () => {
    expect([...SALES_MANAGER_GRANTS].sort()).toEqual(salesManifest.permissions.map((p) => p.permissionKey).sort());
  });

  it("Accountant receives finance, invoice post, credit note post/apply, sales return complete, and collection permissions", () => {
    expect(PRICE_LIST_GRANTS.Accountant).toEqual([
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
    ]);
  });

  it("Viewer and Administrator receive no Price List grants", () => {
    expect(PRICE_LIST_GRANTS.Viewer).toBeUndefined();
    expect(PRICE_LIST_GRANTS.Administrator).toBeUndefined();
  });

  it("Purchase Manager receives all declared Purchase permissions and Accountant receives view", () => {
    expect([...(PURCHASE_GRANTS["Purchase Manager"] ?? [])].sort()).toEqual(
      purchaseManifest.permissions.map((p) => p.permissionKey).sort(),
    );
    expect(PURCHASE_GRANTS.Accountant).toEqual([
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
    ]);
  });

  it("Accountant receives all declared Banking permissions", () => {
    expect([...(BANKING_GRANTS.Accountant ?? [])].sort()).toEqual(
      bankingManifest.permissions.map((p) => p.permissionKey).sort(),
    );
  });

  it("Sales Manager receives all declared CRM permissions", () => {
    expect([...(CRM_GRANTS["Sales Manager"] ?? [])].sort()).toEqual(
      crmManifest.permissions.map((p) => p.permissionKey).sort(),
    );
  });

  it("HR Manager receives all declared Payroll permissions and Accountant receives view", () => {
    expect([...(PAYROLL_GRANTS["HR Manager"] ?? [])].sort()).toEqual(
      payrollManifest.permissions.map((p) => p.permissionKey).sort(),
    );
    expect(PAYROLL_GRANTS.Accountant).toEqual([
      "payroll.employee.view",
      "payroll.attendance.view",
      "payroll.leave.view",
      "payroll.salary.view",
      "payroll.run.view",
      "payroll.run.post",
      "payroll.payslip.view",
    ]);
  });

  it("Accountant receives all declared Reporting permissions and operational managers receive view", () => {
    expect([...(REPORTING_GRANTS.Accountant ?? [])].sort()).toEqual(
      reportingManifest.permissions.map((p) => p.permissionKey).sort(),
    );
    for (const roleName of ["Sales Manager", "Purchase Manager", "HR Manager"]) {
      expect(REPORTING_GRANTS[roleName]).toEqual([
        "reporting.report.view",
        "reporting.dashboard.view",
        "reporting.kpi.view",
      ]);
    }
  });

  it("Administrator receives all Part 12 Audit, Notification, and Platform permissions", () => {
    const expected = [
      ...auditManifest.permissions,
      ...notificationManifest.permissions,
      ...platformManifest.permissions,
    ].map((p) => p.permissionKey);
    expect([...(PLATFORM_GRANTS.Administrator ?? [])].sort()).toEqual(expected.sort());
  });

  it("Administrator receives all Wave A/B/C completion permissions", () => {
    const expected = [
      ...governanceManifest.permissions,
      ...accountingExtManifest.permissions,
      ...inventoryExtManifest.permissions,
    ].map((p) => p.permissionKey);
    expect([...(COMPLETION_GRANTS.Administrator ?? [])].sort()).toEqual(expected.sort());
  });
});

describe("grantRolePermissions", () => {
  it("grants every missing permission through assignPermission", async () => {
    const deps = buildDeps();

    const granted = await grantRolePermissions(TENANT_ID, "Sales Manager", SALES_MANAGER_GRANTS, deps);

    expect(granted).toEqual(SALES_MANAGER_GRANTS);
    expect(deps.repository.assignPermissionToRole).toHaveBeenCalledTimes(40);
  });

  it("is idempotent — permissions the Role already holds are skipped", async () => {
    const deps = buildDeps([...SALES_MANAGER_GRANTS]);

    const granted = await grantRolePermissions(TENANT_ID, "Sales Manager", SALES_MANAGER_GRANTS, deps);

    expect(granted).toEqual([]);
    expect(deps.repository.assignPermissionToRole).not.toHaveBeenCalled();
  });

  it("grants only what is missing on a partial earlier run", async () => {
    const deps = buildDeps(["sales.price_list.view"]);

    const granted = await grantRolePermissions(TENANT_ID, "Sales Manager", SALES_MANAGER_GRANTS, deps);

    expect(granted).not.toContain("sales.price_list.view");
    expect(granted).toHaveLength(39);
  });

  it("fails loudly when the Role has not been seeded", async () => {
    const deps = buildDeps();
    (deps.repository.findRoleByName as jest.Mock).mockResolvedValue(null);

    await expect(grantRolePermissions(TENANT_ID, "Sales Manager", ["sales.price_list.view"], deps)).rejects.toThrow(/not found/);
  });
});
