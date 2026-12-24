// 03_ARCHITECTURE.md Ch.6.7 module manifest for Platform (Ch.87–90, ADR-041).
import { ModuleManifest } from "../../common/types/module-manifest.interface";

export const platformManifest: ModuleManifest = {
  name: "Platform",
  description: "Attachments, Bulk Imports, Audited Exports, and Scoped API Integrations (Ch.87–90).",
  permissions: [
    { permissionKey: "platform.attachment.view", moduleName: "platform", resource: "attachment", action: "VIEW", description: "View supporting record Attachments." },
    { permissionKey: "platform.attachment.create", moduleName: "platform", resource: "attachment", action: "CREATE", description: "Attach supporting files to business records." },
    { permissionKey: "platform.attachment.delete", moduleName: "platform", resource: "attachment", action: "DELETE", description: "Delete Attachments past their retention window." },
    { permissionKey: "platform.import.view", moduleName: "platform", resource: "import", action: "VIEW", description: "View bulk Import jobs and error reports." },
    { permissionKey: "platform.import.execute", moduleName: "platform", resource: "import", action: "CREATE", description: "Execute validated bulk Import jobs." },
    { permissionKey: "platform.export.view", moduleName: "platform", resource: "export", action: "VIEW", description: "View Export audit logs." },
    { permissionKey: "platform.export.execute", moduleName: "platform", resource: "export", action: "CREATE", description: "Execute permission-scoped data Exports." },
    { permissionKey: "platform.integration.view", moduleName: "platform", resource: "integration", action: "VIEW", description: "View API Integrations and granted scopes." },
    { permissionKey: "platform.integration.create", moduleName: "platform", resource: "integration", action: "CREATE", description: "Request new external API Integrations." },
    { permissionKey: "platform.integration.authorize", moduleName: "platform", resource: "integration", action: "APPROVE", description: "Approve scopes and issue credentials for API Integrations." },
    { permissionKey: "platform.integration.revoke", moduleName: "platform", resource: "integration", action: "DELETE", description: "Immediately revoke API Integration access." },
  ],
  publishes: { contracts: [], events: [] },
  consumes: {
    contracts: ["IAuthorizationPermissionCheckContract", "IAuditRecordContract"],
    events: [],
  },
};

export default platformManifest;
