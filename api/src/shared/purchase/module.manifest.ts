// 03_ARCHITECTURE.md Ch.6.7 module manifest for the Purchase module
// (`shared/purchase/`, mounted by module-registry.ts — ADR-017).
import { ModuleManifest } from "../../common/types/module-manifest.interface";

export const purchaseManifest: ModuleManifest = {
  name: "Purchase",
  description: "Owns Vendors and procurement workflows (Part 6 — Purchase).",
  permissions: [
    {
      permissionKey: "purchase.vendor.view",
      moduleName: "purchase",
      resource: "vendor",
      action: "VIEW",
      description: "View or list Vendors.",
    },
    {
      permissionKey: "purchase.vendor.create",
      moduleName: "purchase",
      resource: "vendor",
      action: "CREATE",
      description: "Create a Prospect Vendor.",
    },
    {
      permissionKey: "purchase.vendor.edit",
      moduleName: "purchase",
      resource: "vendor",
      action: "EDIT",
      description: "Update Vendor profile details or status.",
    },
    {
      permissionKey: "purchase.vendor.qualify",
      moduleName: "purchase",
      resource: "vendor",
      action: "APPROVE",
      description: "Qualify/approve a Prospect Vendor for Purchase Orders.",
    },
    {
      permissionKey: "purchase.vendor.edit_banking",
      moduleName: "purchase",
      resource: "vendor",
      action: "EDIT",
      description: "Update or verify Vendor banking details.",
    },
    {
      permissionKey: "purchase.purchase_request.view",
      moduleName: "purchase",
      resource: "purchase_request",
      action: "VIEW",
      description: "View or list Purchase Requests.",
    },
    {
      permissionKey: "purchase.purchase_request.create",
      moduleName: "purchase",
      resource: "purchase_request",
      action: "CREATE",
      description: "Create a Draft Purchase Request.",
    },
    {
      permissionKey: "purchase.purchase_request.edit",
      moduleName: "purchase",
      resource: "purchase_request",
      action: "EDIT",
      description: "Edit a Draft Purchase Request.",
    },
    {
      permissionKey: "purchase.purchase_request.submit",
      moduleName: "purchase",
      resource: "purchase_request",
      action: "EDIT",
      description: "Submit a Draft Purchase Request for approval.",
    },
    {
      permissionKey: "purchase.purchase_request.approve",
      moduleName: "purchase",
      resource: "purchase_request",
      action: "APPROVE",
      description: "Approve or reject a Pending Purchase Request.",
    },
    {
      permissionKey: "purchase.purchase_order.view",
      moduleName: "purchase",
      resource: "purchase_order",
      action: "VIEW",
      description: "View or list Purchase Orders.",
    },
    {
      permissionKey: "purchase.purchase_order.create",
      moduleName: "purchase",
      resource: "purchase_order",
      action: "CREATE",
      description: "Create a Draft Purchase Order (directly or from an Approved Purchase Request).",
    },
    {
      permissionKey: "purchase.purchase_order.edit",
      moduleName: "purchase",
      resource: "purchase_order",
      action: "EDIT",
      description: "Edit a Draft Purchase Order.",
    },
    {
      permissionKey: "purchase.purchase_order.confirm",
      moduleName: "purchase",
      resource: "purchase_order",
      action: "APPROVE",
      description: "Confirm a Draft Purchase Order.",
    },
    {
      permissionKey: "purchase.purchase_order.cancel",
      moduleName: "purchase",
      resource: "purchase_order",
      action: "DELETE",
      description: "Cancel a Draft Purchase Order.",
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

export default purchaseManifest;
