# Purchase Module — Permission Matrix

**Status:** Approved (`12_MODULE_DEVELOPMENT_GUIDE.md` MOD-069, ADR-017).

**Scope:** Vendor (`00_BUSINESS_RULES.md` Ch.54, ADR-017), Purchase Request (`00_BUSINESS_RULES.md` Ch.55, ADR-018), and Purchase Order (`00_BUSINESS_RULES.md` Ch.56, ADR-019).

## Matrix

| Permission key | Action | Resource | PRM-002 category | Use case | Default role(s) |
|---|---|---|---|---|---|
| `purchase.vendor.view` | View or list Vendors | Vendor | View | `getVendor`, `listVendorsByCompany` | Purchase Manager, Accountant |
| `purchase.vendor.create` | Create a Prospect Vendor | Vendor | Create | `createVendor` | Purchase Manager |
| `purchase.vendor.edit` | Update Vendor profile details or status | Vendor | Edit | `updateVendor`, `updateVendorStatus` | Purchase Manager |
| `purchase.vendor.qualify` | Qualify/approve a Prospect Vendor (`VEN-003`, §54.13) | Vendor | Approve | `qualifyVendor` | Purchase Manager |
| `purchase.vendor.edit_banking` | Update or verify Vendor banking details (§54.18) | Vendor | Edit (sensitive, MOD-071) | `updateVendorBanking` | Purchase Manager |
| `purchase.purchase_request.view` | View or list Purchase Requests | Purchase Request | View | `getPurchaseRequest`, `listPurchaseRequestsByCompany` | Purchase Manager, Accountant |
| `purchase.purchase_request.create` | Create a Draft Purchase Request | Purchase Request | Create | `createPurchaseRequest` | Purchase Manager |
| `purchase.purchase_request.edit` | Edit a Draft Purchase Request | Purchase Request | Edit | `updatePurchaseRequest` | Purchase Manager |
| `purchase.purchase_request.submit` | Submit a Draft Purchase Request for approval | Purchase Request | Edit | `submitPurchaseRequest` | Purchase Manager |
| `purchase.purchase_request.approve` | Approve or reject a Pending Purchase Request (APR-002, §55.18) | Purchase Request | Approve | `approvePurchaseRequest`, `rejectPurchaseRequest` | Purchase Manager |
| `purchase.purchase_order.view` | View or list Purchase Orders | Purchase Order | View | `getPurchaseOrder`, `listPurchaseOrdersByCompany` | Purchase Manager, Accountant |
| `purchase.purchase_order.create` | Create a Draft Purchase Order (directly or from Approved PR) | Purchase Order | Create | `createPurchaseOrder`, `createPurchaseOrderFromRequest` | Purchase Manager |
| `purchase.purchase_order.edit` | Edit a Draft Purchase Order | Purchase Order | Edit | `updatePurchaseOrder` | Purchase Manager |
| `purchase.purchase_order.confirm` | Confirm a Draft Purchase Order (§56.18, APR-002) | Purchase Order | Approve | `confirmPurchaseOrder` | Purchase Manager |
| `purchase.purchase_order.cancel` | Cancel a Draft Purchase Order | Purchase Order | Delete | `cancelPurchaseOrder` | Purchase Manager |

## Enforcement

Per `09_SECURITY_GUIDELINES.md` AUTHZ-003, every key is checked both in Presentation (`createPermissionMiddleware`) and authoritatively in Business (`requireVendorPermission`). Audit logging stays deferred to Chapter 85 (`ADR-006`).
