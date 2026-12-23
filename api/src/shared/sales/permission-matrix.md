# Sales Module — Permission Matrix

**Status:** Approved (`12_MODULE_DEVELOPMENT_GUIDE.md` MOD-069) — keys and default roles approved via the Chapter 46 authorization prerequisite (ADR-008). This matrix is the authoritative Sales permission definition.
- **Not yet in effect:** no key is seeded, granted to a Role, or enforced on any route or use case. Enforcement goes through Authorization's published permission-check contract (ADR-008); seeding/granting needs its own decision (ADR-008 Consequences).

**Scope:** Price List (`00_BUSINESS_RULES.md` Ch.46), Quotation (`00_BUSINESS_RULES.md` Ch.47, ADR-010), Sales Order (`00_BUSINESS_RULES.md` Ch.48, ADR-011), Delivery (`00_BUSINESS_RULES.md` Ch.49, ADR-012), Invoice (`00_BUSINESS_RULES.md` Ch.50, ADR-013), Credit Note (`00_BUSINESS_RULES.md` Ch.51, ADR-014), Sales Return (`00_BUSINESS_RULES.md` Ch.52, ADR-015), and Collections (`00_BUSINESS_RULES.md` Ch.53, ADR-016). Customer (Ch.45) shipped without permission keys, except the Price List assignment permission Chapter 46 requires.

## Conventions applied

| Source | Rule | How this matrix applies it |
|---|---|---|
| `03_ARCHITECTURE.md` Ch.9.5 naming table; `09_SECURITY_GUIDELINES.md` AUTHZ-002 | Keys are `module.resource.action`, snake_case; granted only through a Role | Module `sales`; resources `price_list`, `price_list_line`, `customer` |
| `00_BUSINESS_RULES.md` PRM-001 | A permission belongs to exactly one module | All keys are `sales.*`; Price List and Customer are both owned by Sales |
| PRM-002 | Permissions are categorized by action type: View, Create, Edit, Approve, Delete | One category per key; line maintenance split into create/edit/delete |
| MOD-070 | Read and write permissions are separate | `view` is separate from every write key |
| MOD-071; Ch.46.14 | Financially significant actions get their own permission | Replacing an effective price (determines revenue) is its own key |
| Ch.46.18 | Price List maintenance uses dedicated permissions, distinct from Sales transaction permissions | No key is shared with Quotation/Sales Order (Ch.47–48) |

## Matrix

| Permission key | Action | Resource | PRM-002 category | Use case | Default role(s) — approved |
|---|---|---|---|---|---|
| `sales.price_list.view` | Resolve/read a Price List price | Price List | View | `resolvePriceListPrice` | Sales Manager, Accountant |
| `sales.price_list.create` | Create a Price List | Price List | Create | `createPriceList` | Sales Manager |
| `sales.price_list.edit` | Update a Price List's name / Currency | Price List | Edit | `updatePriceList` | Sales Manager |
| `sales.price_list_line.create` | Add a line | Price List Line | Create | `addPriceListLine` | Sales Manager |
| `sales.price_list_line.edit` | Edit a future-dated line; set a line's end date | Price List Line | Edit | `updatePriceListLine`, `setPriceListLineEndDate` | Sales Manager |
| `sales.price_list_line.delete` | Remove a future-dated line | Price List Line | Delete | `removePriceListLine` | Sales Manager |
| `sales.price_list_line.replace` | Replace an effective line's price (ADR-007) | Price List Line | Edit (financially significant, MOD-071) | `replacePriceListLinePrice` | Sales Manager |
| `sales.customer.assign_price_list` | Assign or clear a Customer's Price List | Customer (Price List assignment only) | Edit | `assignCustomerPriceList` | Sales Manager |
| `sales.quotation.view` | View or list Quotations | Quotation | View | `getQuotation`, `listQuotationsByCompany` | Sales Manager, Accountant |
| `sales.quotation.create` | Create a Draft Quotation | Quotation | Create | `createQuotation` | Sales Manager |
| `sales.quotation.edit` | Edit a Draft Quotation | Quotation | Edit | `updateQuotation` | Sales Manager |
| `sales.quotation.send` | Send a Draft Quotation to a Customer | Quotation | Approve | `sendQuotation` | Sales Manager |
| `sales.quotation.respond` | Mark a Sent Quotation Accepted, Rejected, or Expired | Quotation | Edit | `acceptQuotation`, `rejectQuotation`, `expireQuotation` | Sales Manager |
| `sales.quotation.override_price` | Use a manual/negotiated unit price on a Quotation Line (MOD-071) | Quotation | Edit (financially significant, MOD-071) | `createQuotation`, `updateQuotation` | Sales Manager |
| `sales.sales_order.view` | View or list Sales Orders | Sales Order | View | `getSalesOrder`, `listSalesOrdersByCompany` | Sales Manager, Accountant |
| `sales.sales_order.create` | Create a Draft Sales Order (directly or from an Accepted Quotation) | Sales Order | Create | `createSalesOrder`, `createSalesOrderFromQuotation` | Sales Manager |
| `sales.sales_order.edit` | Edit a Draft Sales Order | Sales Order | Edit | `updateSalesOrder` | Sales Manager |
| `sales.sales_order.confirm` | Confirm a Sales Order and reserve Stock (distinct from create, §48.18) | Sales Order | Approve | `confirmSalesOrder` | Sales Manager |
| `sales.sales_order.cancel` | Cancel a Sales Order and release Stock reservations | Sales Order | Delete | `cancelSalesOrder` | Sales Manager |
| `sales.sales_order.override_credit` | Confirm a Sales Order exceeding Customer credit limit (SO-002) | Sales Order | Approve | `confirmSalesOrder` | Sales Manager |
| `sales.delivery.view` | View or list Deliveries | Delivery | View | `getDelivery`, `listDeliveriesByCompany` | Sales Manager, Accountant |
| `sales.delivery.create` | Prepare a Delivery from a Confirmed/Partially Delivered Sales Order | Delivery | Create | `createDelivery` | Sales Manager |
| `sales.delivery.dispatch` | Dispatch a Delivery and issue Stock (DLV-002) | Delivery | Approve | `dispatchDelivery` | Sales Manager |
| `sales.delivery.complete` | Mark a Dispatched Delivery as Delivered | Delivery | Edit | `markDeliveryDelivered` | Sales Manager |
| `sales.invoice.view` | View or list Invoices | Invoice | View | `getInvoice`, `listInvoicesByCompany` | Sales Manager, Accountant |
| `sales.invoice.create` | Prepare a Draft Invoice from a Sales Order or Delivery | Invoice | Create | `createInvoice` | Sales Manager |
| `sales.invoice.post` | Post an Invoice and generate its Journal Entry (INV-002, §50.18) | Invoice | Approve | `postInvoice` | Sales Manager, Accountant |
| `sales.credit_note.view` | View or list Credit Notes | Credit Note | View | `getCreditNote`, `listCreditNotesByCompany` | Sales Manager, Accountant |
| `sales.credit_note.create` | Prepare a Draft Credit Note against an Invoice | Credit Note | Create | `createCreditNote` | Sales Manager |
| `sales.credit_note.post` | Post a Credit Note and generate its reversing Journal Entry (CRN-002, §51.18) | Credit Note | Approve | `postCreditNote` | Sales Manager, Accountant |
| `sales.credit_note.apply` | Apply a Posted Credit Note against its Invoice balance (CRN-001) | Credit Note | Approve | `applyCreditNote` | Sales Manager, Accountant |
| `sales.sales_return.view` | View or list Sales Returns | Sales Return | View | `getSalesReturn`, `listSalesReturnsByCompany` | Sales Manager, Accountant |
| `sales.sales_return.create` | Request a Sales Return against a Posted Invoice (SRT-001) | Sales Return | Create | `createSalesReturn` | Sales Manager |
| `sales.sales_return.approve` | Approve a requested Sales Return (issue RMA) | Sales Return | Approve | `approveSalesReturn` | Sales Manager |
| `sales.sales_return.receive` | Record physical receipt of returned goods at Warehouse | Sales Return | Edit | `receiveSalesReturn` | Sales Manager |
| `sales.sales_return.inspect` | Assess condition (resalable vs. damaged) of received returns (§52.18) | Sales Return | Approve | `inspectSalesReturn` | Sales Manager |
| `sales.sales_return.complete` | Restock resalable goods and generate Credit Note (SRT-002/SRT-003) | Sales Return | Approve | `completeSalesReturn` | Sales Manager, Accountant |
| `sales.collection.view` | View or list Collections and AR Aging | Collection | View | `getCollection`, `listCollectionsByCompany`, `getArAging` | Sales Manager, Accountant |
| `sales.collection.create` | Record a Customer payment Collection and post Receipt JE (§53.14, §53.18) | Collection | Create | `createCollection` | Sales Manager, Accountant |
| `sales.collection.allocate` | Allocate unallocated Collection credit to Invoices (COL-001–COL-003) | Collection | Approve | `allocateCollection` | Sales Manager, Accountant |

## Notes

1. **The default roles are a Tech Lead decision, not handbook facts.**
   - "Sales Manager" and "Accountant" appear in ROL-002 only as *examples* of standard Roles.
   - §46.13 names Sales Manager as the *approver* of Price List changes, not the role that makes them.
   - No handbook section assigns a role to reading prices or to Customer Price List assignment.
2. **Customer assignment.** It uses the dedicated `sales.customer.assign_price_list` key, not a general Customer edit key (none exists). This follows Ch.46.18 (dedicated Price List permissions) and Ch.45.18 (Customer master-data permission distinct from transactions).

## Enforcement (not yet implemented)

Per `09_SECURITY_GUIDELINES.md` AUTHZ-003, each key is checked in two places through Authorization's published permission-check contract (ADR-008):
- **Fast-fail:** in the Presentation layer, through `common/middleware/permission.middleware.ts`.
- **Authoritative:** in the Business layer, inside the use case.

Audit of Price List changes stays deferred to Chapter 85 (ADR-006).
