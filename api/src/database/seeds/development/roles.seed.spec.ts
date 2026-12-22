import { grantRolePermissions, PRICE_LIST_GRANTS } from "./roles.seed";
import { salesManifest } from "../../../shared/sales/module.manifest";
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

  it("Accountant receives only sales.price_list.view", () => {
    expect(PRICE_LIST_GRANTS.Accountant).toEqual(["sales.price_list.view"]);
  });

  it("Viewer and Administrator receive no Price List grants", () => {
    expect(PRICE_LIST_GRANTS.Viewer).toBeUndefined();
    expect(PRICE_LIST_GRANTS.Administrator).toBeUndefined();
  });
});

describe("grantRolePermissions", () => {
  it("grants every missing permission through assignPermission", async () => {
    const deps = buildDeps();

    const granted = await grantRolePermissions(TENANT_ID, "Sales Manager", SALES_MANAGER_GRANTS, deps);

    expect(granted).toEqual(SALES_MANAGER_GRANTS);
    expect(deps.repository.assignPermissionToRole).toHaveBeenCalledTimes(8);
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
    expect(granted).toHaveLength(7);
  });

  it("fails loudly when the Role has not been seeded", async () => {
    const deps = buildDeps();
    (deps.repository.findRoleByName as jest.Mock).mockResolvedValue(null);

    await expect(grantRolePermissions(TENANT_ID, "Sales Manager", ["sales.price_list.view"], deps)).rejects.toThrow(/not found/);
  });
});
