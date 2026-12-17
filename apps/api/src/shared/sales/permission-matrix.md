# Sales Module — Permission Matrix

**Status:** Approved (`12_MODULE_DEVELOPMENT_GUIDE.md` MOD-069) — keys and default roles approved via the Chapter 46 authorization prerequisite (ADR-008). This matrix is the authoritative Sales permission definition.
- **Not yet in effect:** no key is seeded, granted to a Role, or enforced on any route or use case. Enforcement goes through Authorization's published permission-check contract (ADR-008); seeding/granting needs its own decision (ADR-008 Consequences).

**Scope:** Price List (`00_BUSINESS_RULES.md` Ch.46) only. Customer (Ch.45) shipped without permission keys. Its keys (Ch.45.18: Customer master-data edit is distinct from Sales Order creation) are not defined here, except the Price List assignment permission Chapter 46 requires.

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
