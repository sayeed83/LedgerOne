import { createAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PrismaReportingRepository } from "../repository/reporting.repository";

export function createReportingDependencies() {
  return {
    repository: new PrismaReportingRepository(),
    authorizationPermissionCheck: createAuthorizationPermissionCheckContract(),
  };
}

export type ReportingDependencies = ReturnType<typeof createReportingDependencies>;
