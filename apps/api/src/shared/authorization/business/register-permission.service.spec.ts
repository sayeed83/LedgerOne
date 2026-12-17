import { registerPermission, RegisterPermissionDeps, RegisterPermissionInput } from "./register-permission.service";
import { PermissionAction } from "../domain/enums/permission-action.enum";
import {
  InvalidPermissionDefinitionError,
  PermissionDefinitionConflictError,
} from "../domain/errors/authorization.errors";
import { buildPermission, createFakeAuthorizationRepository } from "./test-support/fixtures";

const definition: RegisterPermissionInput = {
  permissionKey: "sales.price_list_line.replace",
  moduleName: "sales",
  resource: "price_list_line",
  action: PermissionAction.Edit,
  description: "Replace an effective Price List Line's price.",
};

function buildDeps(): RegisterPermissionDeps {
  return { repository: createFakeAuthorizationRepository() };
}

describe("registerPermission (ADR-009)", () => {
  it("creates a Permission whose key is not yet registered", async () => {
    const deps = buildDeps();
    (deps.repository.findPermissionByKey as jest.Mock).mockResolvedValue(null);
    const created = buildPermission({ ...definition });
    (deps.repository.createPermission as jest.Mock).mockResolvedValue(created);

    await expect(registerPermission(definition, deps)).resolves.toBe(created);
    expect(deps.repository.createPermission).toHaveBeenCalledWith(definition);
  });

  it("returns an identical existing definition without creating a duplicate (idempotent)", async () => {
    const deps = buildDeps();
    const existing = buildPermission({ ...definition });
    (deps.repository.findPermissionByKey as jest.Mock).mockResolvedValue(existing);

    await expect(registerPermission(definition, deps)).resolves.toBe(existing);
    expect(deps.repository.createPermission).not.toHaveBeenCalled();
  });

  it.each([
    ["moduleName", { moduleName: "inventory" }],
    ["resource", { resource: "price_list" }],
    ["action", { action: PermissionAction.Approve }],
    ["description", { description: "Something else." }],
  ])("rejects an existing key registered with a different %s, never overwriting it", async (_field, difference) => {
    const deps = buildDeps();
    (deps.repository.findPermissionByKey as jest.Mock).mockResolvedValue(buildPermission({ ...definition, ...difference }));

    await expect(registerPermission(definition, deps)).rejects.toThrow(PermissionDefinitionConflictError);
    expect(deps.repository.createPermission).not.toHaveBeenCalled();
  });

  it.each([
    ["a key with two segments", { permissionKey: "sales.price_list" }],
    ["a key that is not snake_case", { permissionKey: "sales.PriceList.view", resource: "PriceList" }],
    ["a moduleName that does not match the key", { moduleName: "inventory" }],
    ["a resource that does not match the key", { resource: "price_list" }],
    ["an unknown action", { action: "PUBLISH" as PermissionAction }],
    ["a blank description", { description: "  " }],
  ])("rejects %s before touching the repository", async (_case, invalid) => {
    const deps = buildDeps();

    await expect(registerPermission({ ...definition, ...invalid }, deps)).rejects.toThrow(InvalidPermissionDefinitionError);
    expect(deps.repository.findPermissionByKey).not.toHaveBeenCalled();
    expect(deps.repository.createPermission).not.toHaveBeenCalled();
  });

  it("propagates repository failures", async () => {
    const deps = buildDeps();
    const failure = new Error("connection lost");
    (deps.repository.findPermissionByKey as jest.Mock).mockRejectedValue(failure);

    await expect(registerPermission(definition, deps)).rejects.toBe(failure);
  });
});
