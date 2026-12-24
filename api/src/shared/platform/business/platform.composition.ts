import { createAuditRecordContract } from "../../audit/module.manifest";
import { createAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PrismaPlatformRepository } from "../repository/platform.repository";

export function createPlatformDependencies() {
  return {
    repository: new PrismaPlatformRepository(),
    authorizationPermissionCheck: createAuthorizationPermissionCheckContract(),
    auditRecord: createAuditRecordContract(),
  };
}

export type PlatformDependencies = ReturnType<typeof createPlatformDependencies>;
