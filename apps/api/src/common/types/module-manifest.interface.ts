// 03_ARCHITECTURE.md Ch.6.7 "Module manifest / registry": each module
// declares what it publishes (contract interfaces + Domain Events it emits)
// and what it consumes (other modules' contracts it calls + events it
// subscribes to), reviewable in isolation without reading the module's
// internal implementation (Decision 6.8.3).
/**
 * A permission a module declares for a capability it owns
 * (03_ARCHITECTURE.md Decision 9.9.1, ADR-009 §1). Carries exactly the
 * fields of Authorization's `Permission` model. `action` is the PRM-002
 * category (00_BUSINESS_RULES.md), spelled as the persisted
 * `PermissionAction` values — a plain union here, since `common/` may not
 * import any module (04_FOLDER_STRUCTURE.md §19.3).
 */
export interface PermissionDefinition {
  /** `module.resource.action`, snake_case (03_ARCHITECTURE.md Ch.9.5, 09_SECURITY_GUIDELINES.md AUTHZ-002). */
  permissionKey: string;
  /** The key's first segment — the owning module (PRM-001). */
  moduleName: string;
  /** The key's second segment — the business object governed. */
  resource: string;
  action: "VIEW" | "CREATE" | "EDIT" | "APPROVE" | "DELETE";
  description: string;
}

export interface ModuleManifest {
  /** PascalCase, singular business capability (03_ARCHITECTURE.md Ch.6.4 naming table). */
  name: string;
  description: string;
  /** Permissions this module owns and declares (ADR-009 §1) — registered by the platform permissions seed; empty when the module defines none. */
  permissions: PermissionDefinition[];
  publishes: {
    /** Published contract interfaces (Ch.6.6.1) other modules may call in-process. */
    contracts: string[];
    /** Domain Events (Ch.6.6.2/Ch.14) this module emits. */
    events: string[];
  };
  consumes: {
    /** Other modules' published contracts this module calls. */
    contracts: string[];
    /** Domain Events this module subscribes to. */
    events: string[];
  };
}
