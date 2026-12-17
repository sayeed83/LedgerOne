import { checkUserPermission, CheckUserPermissionDeps } from "./check-user-permission.service";
import { buildPermission, buildRole, createFakeAuthorizationRepository } from "./test-support/fixtures";

const userUuid = "00000000-0000-0000-0000-000000000099";
const permissionKey = "sales.price_list.create";

function buildDeps(): CheckUserPermissionDeps {
  return { repository: createFakeAuthorizationRepository() };
}

function grant(deps: CheckUserPermissionDeps, keys: string[]) {
  const role = buildRole();
  (deps.repository.listRolesForUser as jest.Mock).mockResolvedValue([role]);
  (deps.repository.listPermissionsForRole as jest.Mock).mockResolvedValue(keys.map((key) => buildPermission({ permissionKey: key })));
  return role;
}

describe("checkUserPermission (ADR-008 contract)", () => {
  it("returns true when one of the user's roles grants the permission", async () => {
    const deps = buildDeps();
    grant(deps, [permissionKey]);

    await expect(checkUserPermission({ tenantId: 1n, userUuid, permissionKey }, deps)).resolves.toBe(true);
  });

  it("returns false when no role grants the permission (PermissionDeniedError becomes false)", async () => {
    const deps = buildDeps();
    grant(deps, ["sales.price_list.view"]);

    await expect(checkUserPermission({ tenantId: 1n, userUuid, permissionKey }, deps)).resolves.toBe(false);
  });

  it("returns false when the user has no roles in the tenant", async () => {
    const deps = buildDeps();
    (deps.repository.listRolesForUser as jest.Mock).mockResolvedValue([]);

    await expect(checkUserPermission({ tenantId: 1n, userUuid, permissionKey }, deps)).resolves.toBe(false);
  });

  it("propagates a repository/infrastructure failure instead of returning false", async () => {
    const deps = buildDeps();
    const failure = new Error("connection lost");
    (deps.repository.listRolesForUser as jest.Mock).mockRejectedValue(failure);

    await expect(checkUserPermission({ tenantId: 1n, userUuid, permissionKey }, deps)).rejects.toBe(failure);
  });

  it("passes tenantId, userUuid, and permissionKey through unchanged", async () => {
    const deps = buildDeps();
    const role = grant(deps, [permissionKey]);

    await checkUserPermission({ tenantId: 42n, userUuid, permissionKey }, deps);

    expect(deps.repository.listRolesForUser).toHaveBeenCalledWith(42n, userUuid);
    expect(deps.repository.listPermissionsForRole).toHaveBeenCalledWith(42n, role.id);
  });

  it("matches the permission key exactly (a different key is not granted)", async () => {
    const deps = buildDeps();
    grant(deps, ["sales.price_list_line.edit"]);

    await expect(
      checkUserPermission({ tenantId: 1n, userUuid, permissionKey: "sales.price_list_line.replace" }, deps),
    ).resolves.toBe(false);
  });
});
