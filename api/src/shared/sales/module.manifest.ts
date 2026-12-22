// 03_ARCHITECTURE.md Ch.6.7 module manifest for the live Sales module
// (`shared/sales/`, mounted by module-registry.ts — ADR-005 §4). Sales
// publishes no contract yet; it consumes Inventory's Product pricing facts
// (Price List PRC-003/PRC-004) and Organization's Company Time Zone (PRC-007),
// obtained only through those modules' published manifests and wired in
// `business/sales.composition.ts` (ADR-005 §5). It also consumes
// Authorization's permission-check contract (ADR-008) for the Price List
// permission keys in `permission-matrix.md` — wired in the composition root
// and used by every Price List use case's authoritative Business-layer
// re-check (AUTHZ-003, `business/price-list-authorization.ts`). No Domain
// Event bus exists yet (Ch.14 infra not built), so this module emits none and
// subscribes to none.
//
// `permissions` declares exactly the approved Price List keys
// (03_ARCHITECTURE.md Decision 9.9.1, ADR-009 §1). `permission-matrix.md` is
// the authoritative definition — if the two ever differ, this list is
// corrected to match it. Registered by the platform permissions seed.
import { ModuleManifest } from "../../common/types/module-manifest.interface";

export const salesManifest: ModuleManifest = {
  name: "Sales",
  description: "Owns Customers and Price Lists (Price List Lines, Customer Price List assignment).",
  permissions: [
    {
      permissionKey: "sales.price_list.view",
      moduleName: "sales",
      resource: "price_list",
      action: "VIEW",
      description: "Resolve/read a Price List price.",
    },
    {
      permissionKey: "sales.price_list.create",
      moduleName: "sales",
      resource: "price_list",
      action: "CREATE",
      description: "Create a Price List.",
    },
    {
      permissionKey: "sales.price_list.edit",
      moduleName: "sales",
      resource: "price_list",
      action: "EDIT",
      description: "Update a Price List's name / Currency.",
    },
    {
      permissionKey: "sales.price_list_line.create",
      moduleName: "sales",
      resource: "price_list_line",
      action: "CREATE",
      description: "Add a Price List Line.",
    },
    {
      permissionKey: "sales.price_list_line.edit",
      moduleName: "sales",
      resource: "price_list_line",
      action: "EDIT",
      description: "Edit a future-dated Price List Line; set a line's end date.",
    },
    {
      permissionKey: "sales.price_list_line.delete",
      moduleName: "sales",
      resource: "price_list_line",
      action: "DELETE",
      description: "Remove a future-dated Price List Line.",
    },
    {
      permissionKey: "sales.price_list_line.replace",
      moduleName: "sales",
      resource: "price_list_line",
      action: "EDIT",
      description: "Replace an effective Price List Line's price.",
    },
    {
      permissionKey: "sales.customer.assign_price_list",
      moduleName: "sales",
      resource: "customer",
      action: "EDIT",
      description: "Assign or clear a Customer's Price List.",
    },
  ],
  publishes: {
    contracts: [],
    events: [],
  },
  consumes: {
    contracts: [
      "IInventoryProductPricingContract",
      "IOrganizationCompanyTimeZoneContract",
      "IAuthorizationPermissionCheckContract",
    ],
    events: [],
  },
};

export default salesManifest;
