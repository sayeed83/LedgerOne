// Aggregates each completed module's router onto the Express app —
// PROJECT_DIRECTORY.md: "Aggregates every module's module.manifest.ts into
// one catalog server.ts/worker.ts mount against," the physical
// implementation of 03_ARCHITECTURE.md Ch.6.7's module registry concept.
//
// Full manifest-driven aggregation (reading each module's
// `module.manifest.ts` to decide what to mount) isn't built yet — the
// manifests now exist and describe each module's public contract, but this
// still registers each completed module's router directly, by name.
// Authentication, Organization, User Management, Authorization,
// Accounting, and Inventory (Product Category) are the only modules
// implemented so far.
//
// jwt-auth + current-tenant are mounted ahead of every module except
// Authentication itself: Authentication's own endpoints (login, refresh,
// logout, forgot/reset-password, mfa/verify) are the token-issuing/
// -exchanging endpoints — by definition reachable before a caller holds an
// access token, so they cannot require one. Organization, User Management,
// Authorization, and Accounting all sit behind a verified identity now — the
// Foundation Readiness Review's top-priority finding
// (09_SECURITY_GUIDELINES.md MTS-001: "never trust a client-supplied tenant
// ID alone").
//
// Organization's mount omits `rewriteHeaderAs` — see
// common/middleware/current-tenant.middleware.ts's header comment for why
// (Organization's own `X-Tenant-Id` header carries a uuid, which this
// middleware cannot derive from the JWT's numeric `tenantId` claim alone).
import { Express } from "express";
import { createDefaultAuthenticationRouter, createAccessTokenVerifier } from "./shared/authentication";
import { createDefaultOrganizationRouter } from "./shared/organization";
import { createDefaultUserManagementRouter } from "./shared/user-management";
import { createDefaultAuthorizationRouter } from "./shared/authorization";
import { createDefaultAccountingRouter } from "./shared/accounting";
import { createDefaultInventoryRouter } from "./shared/inventory";
import { createDefaultSalesRouter, createDefaultPriceListRouter } from "./shared/sales";
import { createJwtAuthMiddleware } from "./common/middleware/jwt-auth.middleware";
import { createCurrentTenantMiddleware } from "./common/middleware/current-tenant.middleware";
import { ModuleManifest } from "./common/types/module-manifest.interface";
import { authenticationManifest } from "./shared/authentication/module.manifest";
import { organizationManifest } from "./shared/organization/module.manifest";
import { userManagementManifest } from "./shared/user-management/module.manifest";
import { authorizationManifest } from "./shared/authorization/module.manifest";
import { inventoryManifest } from "./shared/inventory/module.manifest";
import { salesManifest } from "./shared/sales/module.manifest";

/**
 * Explicit catalog of the live modules' manifests (PROJECT_DIRECTORY.md
 * "aggregates every module's module.manifest.ts into one catalog";
 * 03_ARCHITECTURE.md Ch.6.7) — maintained by hand alongside the router
 * mounts below, never discovered by filesystem scanning (ADR-009 §3). Read by
 * the platform permissions seed to register each module's declared
 * permissions. Router mounting is not driven by this catalog yet.
 *
 * Accounting is mounted below but has no `module.manifest.ts` yet, so it
 * cannot be listed; it declares no permissions.
 */
export const MODULE_MANIFESTS: readonly ModuleManifest[] = [
  authenticationManifest,
  organizationManifest,
  userManagementManifest,
  authorizationManifest,
  inventoryManifest,
  salesManifest,
];

export function registerModules(app: Express): void {
  app.use("/api/v1/auth", createDefaultAuthenticationRouter());

  // One verifier instance, reused across every protected mount below —
  // each `createJwtAuthMiddleware(...)` call just wraps it as Express
  // middleware, it doesn't re-load keys or re-construct anything.
  const jwtAuthMiddleware = createJwtAuthMiddleware(createAccessTokenVerifier());

  app.use("/api/v1/organization", jwtAuthMiddleware, createCurrentTenantMiddleware(), createDefaultOrganizationRouter());

  app.use(
    "/api/v1/users",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createDefaultUserManagementRouter(),
  );

  app.use(
    "/api/v1/authorization",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createDefaultAuthorizationRouter(),
  );

  app.use(
    "/api/v1/accounting",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createDefaultAccountingRouter(),
  );

  app.use(
    "/api/v1/inventory",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createDefaultInventoryRouter(),
  );

  // Resource-named mounts (`/api/v1/customers`, `/api/v1/price-lists`), not
  // module-named (`/api/v1/sales`) — see shared/sales/index.ts's own header
  // comment.
  app.use(
    "/api/v1/customers",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createDefaultSalesRouter(),
  );

  app.use(
    "/api/v1/price-lists",
    jwtAuthMiddleware,
    createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" }),
    createDefaultPriceListRouter(),
  );
}
