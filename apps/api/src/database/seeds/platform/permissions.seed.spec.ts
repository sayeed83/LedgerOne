import { registerManifestPermissions } from "./permissions.seed";
import { MODULE_MANIFESTS } from "../../../module-registry";
import { ModuleManifest } from "../../../common/types/module-manifest.interface";
import { salesManifest } from "../../../shared/sales/module.manifest";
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
    for (const manifest of MODULE_MANIFESTS.filter((m) => m !== salesManifest)) {
      expect(manifest.permissions).toEqual([]);
    }
  });
});

describe("registerManifestPermissions (ADR-009 §2)", () => {
  it("registers all eight Price List permissions from the catalog", async () => {
    const { deps, store } = buildStatefulDeps();

    const registered = await registerManifestPermissions(MODULE_MANIFESTS, deps);

    expect(registered.sort()).toEqual(Object.keys(APPROVED_PRICE_LIST_PERMISSIONS).sort());
    expect([...store.keys()].sort()).toEqual(Object.keys(APPROVED_PRICE_LIST_PERMISSIONS).sort());
    for (const [key, action] of Object.entries(APPROVED_PRICE_LIST_PERMISSIONS)) {
      expect(store.get(key)?.action).toBe(action);
    }
  });

  it("is idempotent — a second run creates nothing new", async () => {
    const { deps, store } = buildStatefulDeps();
    await registerManifestPermissions(MODULE_MANIFESTS, deps);
    (deps.repository.createPermission as jest.Mock).mockClear();

    await registerManifestPermissions(MODULE_MANIFESTS, deps);

    expect(deps.repository.createPermission).not.toHaveBeenCalled();
    expect(store.size).toBe(8);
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
