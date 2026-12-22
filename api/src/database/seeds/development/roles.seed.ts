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
  ],
  Accountant: ["sales.price_list.view"],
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
}
