// 03_ARCHITECTURE.md Ch.6.7 module manifest for Notifications (Ch.86, ADR-041).
import { ModuleManifest } from "../../common/types/module-manifest.interface";

export const notificationManifest: ModuleManifest = {
  name: "Notification",
  description: "Best-effort Notifications and user channel preferences (Ch.86, NTF-001–NTF-003).",
  permissions: [
    {
      permissionKey: "notification.notification.view",
      moduleName: "notification",
      resource: "notification",
      action: "VIEW",
      description: "View Notifications and channel preferences.",
    },
    {
      permissionKey: "notification.notification.send",
      moduleName: "notification",
      resource: "notification",
      action: "CREATE",
      description: "Trigger or send Notifications.",
    },
    {
      permissionKey: "notification.preference.manage",
      moduleName: "notification",
      resource: "preference",
      action: "EDIT",
      description: "Update per-user Notification channel preferences.",
    },
  ],
  publishes: {
    contracts: [],
    events: [],
  },
  consumes: {
    contracts: ["IAuthorizationPermissionCheckContract"],
    events: [],
  },
};

export default notificationManifest;
