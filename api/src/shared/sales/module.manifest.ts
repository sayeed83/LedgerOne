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
    {
      permissionKey: "sales.quotation.view",
      moduleName: "sales",
      resource: "quotation",
      action: "VIEW",
      description: "View or list Quotations.",
    },
    {
      permissionKey: "sales.quotation.create",
      moduleName: "sales",
      resource: "quotation",
      action: "CREATE",
      description: "Create a Draft Quotation.",
    },
    {
      permissionKey: "sales.quotation.edit",
      moduleName: "sales",
      resource: "quotation",
      action: "EDIT",
      description: "Edit a Draft Quotation.",
    },
    {
      permissionKey: "sales.quotation.send",
      moduleName: "sales",
      resource: "quotation",
      action: "APPROVE",
      description: "Send a Draft Quotation to a Customer.",
    },
    {
      permissionKey: "sales.quotation.respond",
      moduleName: "sales",
      resource: "quotation",
      action: "EDIT",
      description: "Mark a Sent Quotation Accepted, Rejected, or Expired.",
    },
    {
      permissionKey: "sales.quotation.override_price",
      moduleName: "sales",
      resource: "quotation",
      action: "EDIT",
      description: "Use a manual/negotiated unit price on a Quotation Line.",
    },
    {
      permissionKey: "sales.sales_order.view",
      moduleName: "sales",
      resource: "sales_order",
      action: "VIEW",
      description: "View or list Sales Orders.",
    },
    {
      permissionKey: "sales.sales_order.create",
      moduleName: "sales",
      resource: "sales_order",
      action: "CREATE",
      description: "Create a Draft Sales Order (directly or from an Accepted Quotation).",
    },
    {
      permissionKey: "sales.sales_order.edit",
      moduleName: "sales",
      resource: "sales_order",
      action: "EDIT",
      description: "Edit a Draft Sales Order.",
    },
    {
      permissionKey: "sales.sales_order.confirm",
      moduleName: "sales",
      resource: "sales_order",
      action: "APPROVE",
      description: "Confirm a Sales Order and reserve Stock.",
    },
    {
      permissionKey: "sales.sales_order.cancel",
      moduleName: "sales",
      resource: "sales_order",
      action: "DELETE",
      description: "Cancel a Sales Order and release Stock reservations.",
    },
    {
      permissionKey: "sales.sales_order.override_credit",
      moduleName: "sales",
      resource: "sales_order",
      action: "APPROVE",
      description: "Confirm a Sales Order exceeding Customer credit limit.",
    },
    {
      permissionKey: "sales.delivery.view",
      moduleName: "sales",
      resource: "delivery",
      action: "VIEW",
      description: "View or list Deliveries.",
    },
    {
      permissionKey: "sales.delivery.create",
      moduleName: "sales",
      resource: "delivery",
      action: "CREATE",
      description: "Prepare a Delivery from a Confirmed or Partially Delivered Sales Order.",
    },
    {
      permissionKey: "sales.delivery.dispatch",
      moduleName: "sales",
      resource: "delivery",
      action: "APPROVE",
      description: "Dispatch a Delivery and issue reserved Stock.",
    },
    {
      permissionKey: "sales.delivery.complete",
      moduleName: "sales",
      resource: "delivery",
      action: "EDIT",
      description: "Mark a Dispatched Delivery as Delivered.",
    },
    {
      permissionKey: "sales.invoice.view",
      moduleName: "sales",
      resource: "invoice",
      action: "VIEW",
      description: "View or list Invoices.",
    },
    {
      permissionKey: "sales.invoice.create",
      moduleName: "sales",
      resource: "invoice",
      action: "CREATE",
      description: "Prepare a Draft Invoice from a Sales Order or Delivery.",
    },
    {
      permissionKey: "sales.invoice.post",
      moduleName: "sales",
      resource: "invoice",
      action: "APPROVE",
      description: "Post an Invoice and generate its Journal Entry.",
    },
    {
      permissionKey: "sales.credit_note.view",
      moduleName: "sales",
      resource: "credit_note",
      action: "VIEW",
      description: "View or list Credit Notes.",
    },
    {
      permissionKey: "sales.credit_note.create",
      moduleName: "sales",
      resource: "credit_note",
      action: "CREATE",
      description: "Prepare a Draft Credit Note against an Invoice.",
    },
    {
      permissionKey: "sales.credit_note.post",
      moduleName: "sales",
      resource: "credit_note",
      action: "APPROVE",
      description: "Post a Credit Note and generate its reversing Journal Entry.",
    },
    {
      permissionKey: "sales.credit_note.apply",
      moduleName: "sales",
      resource: "credit_note",
      action: "APPROVE",
      description: "Apply a Posted Credit Note against its Invoice balance.",
    },
    {
      permissionKey: "sales.sales_return.view",
      moduleName: "sales",
      resource: "sales_return",
      action: "VIEW",
      description: "View or list Sales Returns.",
    },
    {
      permissionKey: "sales.sales_return.create",
      moduleName: "sales",
      resource: "sales_return",
      action: "CREATE",
      description: "Request a Sales Return against a Posted Invoice.",
    },
    {
      permissionKey: "sales.sales_return.approve",
      moduleName: "sales",
      resource: "sales_return",
      action: "APPROVE",
      description: "Approve a requested Sales Return (issue RMA).",
    },
    {
      permissionKey: "sales.sales_return.receive",
      moduleName: "sales",
      resource: "sales_return",
      action: "EDIT",
      description: "Record physical receipt of returned goods at Warehouse.",
    },
    {
      permissionKey: "sales.sales_return.inspect",
      moduleName: "sales",
      resource: "sales_return",
      action: "APPROVE",
      description: "Assess condition (resalable vs. damaged) of received returns.",
    },
    {
      permissionKey: "sales.sales_return.complete",
      moduleName: "sales",
      resource: "sales_return",
      action: "APPROVE",
      description: "Restock resalable goods and generate Credit Note.",
    },
    {
      permissionKey: "sales.collection.view",
      moduleName: "sales",
      resource: "collection",
      action: "VIEW",
      description: "View or list Collections and AR Aging.",
    },
    {
      permissionKey: "sales.collection.create",
      moduleName: "sales",
      resource: "collection",
      action: "CREATE",
      description: "Record a Customer payment Collection and post its Receipt Journal Entry.",
    },
    {
      permissionKey: "sales.collection.allocate",
      moduleName: "sales",
      resource: "collection",
      action: "APPROVE",
      description: "Allocate unallocated Collection credit to Invoices.",
    },
  ],
  publishes: {
    contracts: [],
    events: [],
  },
  consumes: {
    contracts: [
      "IInventoryProductPricingContract",
      "IInventoryStockReservationContract",
      "IOrganizationCompanyTimeZoneContract",
      "IAuthorizationPermissionCheckContract",
      "IAccountingJournalPostingContract",
    ],
    events: [],
  },
};

export default salesManifest;
