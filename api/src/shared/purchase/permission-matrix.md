# Purchase Module — Permission Matrix

**Status:** Approved (`12_MODULE_DEVELOPMENT_GUIDE.md` MOD-069, ADR-017).

**Scope:** Vendor (`00_BUSINESS_RULES.md` Ch.54, ADR-017), Purchase Request (`00_BUSINESS_RULES.md` Ch.55, ADR-018), Purchase Order (`00_BUSINESS_RULES.md` Ch.56, ADR-019), Goods Receipt (`00_BUSINESS_RULES.md` Ch.57, ADR-020), Purchase Invoice (`00_BUSINESS_RULES.md` Ch.58, ADR-021), Debit Note (`00_BUSINESS_RULES.md` Ch.59, ADR-022), and Purchase Return (`00_BUSINESS_RULES.md` Ch.60, ADR-023).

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
| `purchase.goods_receipt.view` | View or list Goods Receipts | Goods Receipt | View | `getGoodsReceipt`, `listGoodsReceiptsByCompany` | Purchase Manager, Accountant |
| `purchase.goods_receipt.create` | Record a Goods Receipt against a Confirmed PO (§57.18) | Goods Receipt | Create | `createGoodsReceipt` | Purchase Manager |
| `purchase.goods_receipt.inspect` | Perform quality inspection (accepted vs. rejected, GRC-003) | Goods Receipt | Approve | `inspectGoodsReceipt` | Purchase Manager |
| `purchase.goods_receipt.accept` | Accept Goods Receipt and post Stock Receipt movement (GRC-002) | Goods Receipt | Approve | `acceptGoodsReceipt` | Purchase Manager |
| `purchase.purchase_invoice.view` | View or list Purchase Invoices | Purchase Invoice | View | `getPurchaseInvoice`, `listPurchaseInvoicesByCompany` | Purchase Manager, Accountant |
| `purchase.purchase_invoice.create` | Record a Draft Purchase Invoice from a PO/GRN | Purchase Invoice | Create | `createPurchaseInvoice` | Purchase Manager |
| `purchase.purchase_invoice.match` | Run three-way match against PO and Goods Receipt (PO-004, PIV-001) | Purchase Invoice | Edit | `matchPurchaseInvoice` | Purchase Manager, Accountant |
| `purchase.purchase_invoice.post` | Post a Matched Purchase Invoice and generate JE (PIV-002, §58.18) | Purchase Invoice | Approve | `postPurchaseInvoice` | Purchase Manager, Accountant |
| `purchase.debit_note.view` | View or list Debit Notes | Debit Note | View | `getDebitNote`, `listDebitNotesByCompany` | Purchase Manager, Accountant |
| `purchase.debit_note.create` | Prepare a Draft Debit Note against a Purchase Invoice | Debit Note | Create | `createDebitNote` | Purchase Manager |
| `purchase.debit_note.post` | Post a Debit Note and generate its reversing JE (DBN-002) | Debit Note | Approve | `postDebitNote` | Purchase Manager, Accountant |
| `purchase.debit_note.apply` | Apply a Posted Debit Note against its Purchase Invoice balance (DBN-001) | Debit Note | Approve | `applyDebitNote` | Purchase Manager, Accountant |
| `purchase.purchase_return.view` | View or list Purchase Returns | Purchase Return | View | `getPurchaseReturn`, `listPurchaseReturnsByCompany` | Purchase Manager, Accountant |
| `purchase.purchase_return.create` | Initiate a Purchase Return against an Accepted Goods Receipt (PRT-001) | Purchase Return | Create | `createPurchaseReturn` | Purchase Manager |
| `purchase.purchase_return.ship` | Ship a Purchase Return back to Vendor and post Stock Issue movement (PRT-002) | Purchase Return | Approve | `shipPurchaseReturn` | Purchase Manager |
| `purchase.purchase_return.complete` | Complete a Shipped Purchase Return and generate its Debit Note (PRT-003) | Purchase Return | Approve | `completePurchaseReturn` | Purchase Manager, Accountant |

## Enforcement

Per `09_SECURITY_GUIDELINES.md` AUTHZ-003, every key is checked both in Presentation (`createPermissionMiddleware`) and authoritatively in Business (`requireVendorPermission`). Audit logging stays deferred to Chapter 85 (`ADR-006`).
