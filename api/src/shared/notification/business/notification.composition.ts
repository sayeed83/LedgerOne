import { createAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PrismaNotificationRepository } from "../repository/notification.repository";

export function createNotificationDependencies() {
  return {
    repository: new PrismaNotificationRepository(),
    authorizationPermissionCheck: createAuthorizationPermissionCheckContract(),
  };
}

export type NotificationDependencies = ReturnType<typeof createNotificationDependencies>;
