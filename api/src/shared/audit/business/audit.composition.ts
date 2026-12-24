import { createAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PrismaAuditRepository } from "../repository/audit.repository";

export function createAuditDependencies() {
  return {
    repository: new PrismaAuditRepository(),
    authorizationPermissionCheck: createAuthorizationPermissionCheckContract(),
  };
}

export type AuditDependencies = ReturnType<typeof createAuditDependencies>;
