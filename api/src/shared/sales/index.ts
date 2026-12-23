// Module entry point — mounts this module's Express router
// (04_FOLDER_STRUCTURE.md Ch.6.3: "index.ts mounts the module's Express
// router"), matching Inventory's/Organization's/Authorization's own
// index.ts. `createSalesRouter` takes `deps` explicitly (no eager
// construction here) so importing this file never has a side effect of
// touching Prisma — tests build the router with fake deps instead.
//
// Routes are resource-named (`/customers`), not module-named (`/sales`) —
// this router is intended to be mounted at `/api/v1/customers` directly
// (module-registry.ts), not `/api/v1/sales`, per this milestone's explicit
// route list.
//
// Route ordering note: `/by-company` (a static path) is registered before
// `/:customerUuid` (a param route) deliberately — Express matches routes in
// registration order, so the literal segment must come first or every
// request for it would instead match `:customerUuid="by-company"`,
// mirroring Inventory's own `/reorder-levels/by-warehouse`-before-
// `/reorder-levels/:reorderLevelUuid` precedent exactly.
import { Router } from "express";
import { createPermissionMiddleware } from "../../common/middleware/permission.middleware";
import { PRICE_LIST_PERMISSIONS } from "./business/price-list-authorization";
import { QUOTATION_PERMISSIONS } from "./business/quotation-authorization";
import { SALES_ORDER_PERMISSIONS } from "./business/sales-order-authorization";
import { DELIVERY_PERMISSIONS } from "./business/delivery-authorization";
import { INVOICE_PERMISSIONS } from "./business/invoice-authorization";
import { CREDIT_NOTE_PERMISSIONS } from "./business/credit-note-authorization";
import { SALES_RETURN_PERMISSIONS } from "./business/sales-return-authorization";
import { COLLECTION_PERMISSIONS } from "./business/collection-authorization";
import { SalesDependencies, createSalesDependencies } from "./business/sales.composition";
import { createCustomerController } from "./presentation/controllers/v1/create-customer.controller";
import { getCustomerController } from "./presentation/controllers/v1/get-customer.controller";
import { updateCustomerController } from "./presentation/controllers/v1/update-customer.controller";
import { listCustomersController } from "./presentation/controllers/v1/list-customers.controller";
import { listCustomersByCompanyController } from "./presentation/controllers/v1/list-customers-by-company.controller";
import { assignCustomerPriceListController } from "./presentation/controllers/v1/assign-customer-price-list.controller";
import { createPriceListController } from "./presentation/controllers/v1/create-price-list.controller";
import { getPriceListController } from "./presentation/controllers/v1/get-price-list.controller";
import { listPriceListsByCompanyController } from "./presentation/controllers/v1/list-price-lists-by-company.controller";
import { updatePriceListController } from "./presentation/controllers/v1/update-price-list.controller";
import { listPriceListLinesController } from "./presentation/controllers/v1/list-price-list-lines.controller";
import { addPriceListLineController } from "./presentation/controllers/v1/add-price-list-line.controller";
import { updatePriceListLineController } from "./presentation/controllers/v1/update-price-list-line.controller";
import { removePriceListLineController } from "./presentation/controllers/v1/remove-price-list-line.controller";
import { setPriceListLineEndDateController } from "./presentation/controllers/v1/set-price-list-line-end-date.controller";
import { replacePriceListLinePriceController } from "./presentation/controllers/v1/replace-price-list-line-price.controller";
import { resolvePriceListPriceController } from "./presentation/controllers/v1/resolve-price-list-price.controller";
import { createQuotationController } from "./presentation/controllers/v1/create-quotation.controller";
import { getQuotationController } from "./presentation/controllers/v1/get-quotation.controller";
import { listQuotationsByCompanyController } from "./presentation/controllers/v1/list-quotations-by-company.controller";
import { updateQuotationController } from "./presentation/controllers/v1/update-quotation.controller";
import { sendQuotationController } from "./presentation/controllers/v1/send-quotation.controller";
import { acceptQuotationController } from "./presentation/controllers/v1/accept-quotation.controller";
import { rejectQuotationController } from "./presentation/controllers/v1/reject-quotation.controller";
import { expireQuotationController } from "./presentation/controllers/v1/expire-quotation.controller";
import { createSalesOrderController } from "./presentation/controllers/v1/create-sales-order.controller";
import { createSalesOrderFromQuotationController } from "./presentation/controllers/v1/create-sales-order-from-quotation.controller";
import { getSalesOrderController, listSalesOrdersByCompanyController } from "./presentation/controllers/v1/get-sales-order.controller";
import { updateSalesOrderController } from "./presentation/controllers/v1/update-sales-order.controller";
import { confirmSalesOrderController, cancelSalesOrderController } from "./presentation/controllers/v1/sales-order-lifecycle.controller";
import {
  createDeliveryController,
  dispatchDeliveryController,
  getDeliveryController,
  listDeliveriesController,
  markDeliveryDeliveredController,
} from "./presentation/controllers/v1/delivery.controller";
import {
  createInvoiceController,
  getInvoiceController,
  listInvoicesController,
  postInvoiceController,
} from "./presentation/controllers/v1/invoice.controller";
import {
  applyCreditNoteController,
  createCreditNoteController,
  getCreditNoteController,
  listCreditNotesController,
  postCreditNoteController,
} from "./presentation/controllers/v1/credit-note.controller";
import {
  approveSalesReturnController,
  completeSalesReturnController,
  createSalesReturnController,
  getSalesReturnController,
  inspectSalesReturnController,
  listSalesReturnsController,
  receiveSalesReturnController,
} from "./presentation/controllers/v1/sales-return.controller";
import {
  allocateCollectionController,
  createCollectionController,
  getArAgingController,
  getCollectionController,
  listCollectionsController,
} from "./presentation/controllers/v1/collection.controller";

export function createSalesRouter(deps: SalesDependencies): Router {
  const router = Router();

  // --- Customer --- (Ch.45) No DELETE route — CUS-003 forbids deletion
  // while transaction history exists (deactivation only, a status-transition
  // concern explicitly out of scope this milestone).
  router.post("/", createCustomerController(deps));
  router.get("/", listCustomersController(deps));
  router.get("/by-company", listCustomersByCompanyController(deps));
  router.get("/:customerUuid", getCustomerController(deps));
  router.put("/:customerUuid", updateCustomerController(deps));

  // --- Customer Price List assignment --- (Ch.46.7 PRC-004/PRC-005)
  // Fast-fail Presentation permission check (AUTHZ-003, ADR-008 §5); the
  // Business layer re-checks authoritatively on every call.
  router.put(
    "/:customerUuid/price-list",
    createPermissionMiddleware(PRICE_LIST_PERMISSIONS.customerAssignPriceList, deps.authorizationPermissionCheck),
    assignCustomerPriceListController(deps),
  );

  return router;
}

/**
 * Resource-named router for Price Lists (`module-registry.ts` mounts it at
 * `/api/v1/price-lists`, matching `/api/v1/customers`). Every route applies
 * the fast-fail Presentation permission check through Authorization's
 * published permission-check contract (AUTHZ-003, ADR-008 §5).
 */
export function createPriceListRouter(deps: SalesDependencies): Router {
  const router = Router();
  const checker = deps.authorizationPermissionCheck;

  router.get("/", createPermissionMiddleware(PRICE_LIST_PERMISSIONS.view, checker), listPriceListsByCompanyController(deps));
  router.post("/", createPermissionMiddleware(PRICE_LIST_PERMISSIONS.create, checker), createPriceListController(deps));
  router.get(
    "/:priceListUuid",
    createPermissionMiddleware(PRICE_LIST_PERMISSIONS.view, checker),
    getPriceListController(deps),
  );
  router.put(
    "/:priceListUuid",
    createPermissionMiddleware(PRICE_LIST_PERMISSIONS.edit, checker),
    updatePriceListController(deps),
  );
  router.get(
    "/:priceListUuid/resolve",
    createPermissionMiddleware(PRICE_LIST_PERMISSIONS.view, checker),
    resolvePriceListPriceController(deps),
  );
  router.get(
    "/:priceListUuid/lines",
    createPermissionMiddleware(PRICE_LIST_PERMISSIONS.view, checker),
    listPriceListLinesController(deps),
  );
  router.post(
    "/:priceListUuid/lines",
    createPermissionMiddleware(PRICE_LIST_PERMISSIONS.lineCreate, checker),
    addPriceListLineController(deps),
  );
  router.put(
    "/:priceListUuid/lines/:lineUuid",
    createPermissionMiddleware(PRICE_LIST_PERMISSIONS.lineEdit, checker),
    updatePriceListLineController(deps),
  );
  router.delete(
    "/:priceListUuid/lines/:lineUuid",
    createPermissionMiddleware(PRICE_LIST_PERMISSIONS.lineDelete, checker),
    removePriceListLineController(deps),
  );
  router.put(
    "/:priceListUuid/lines/:lineUuid/end-date",
    createPermissionMiddleware(PRICE_LIST_PERMISSIONS.lineEdit, checker),
    setPriceListLineEndDateController(deps),
  );
  router.post(
    "/:priceListUuid/lines/:lineUuid/replace",
    createPermissionMiddleware(PRICE_LIST_PERMISSIONS.lineReplace, checker),
    replacePriceListLinePriceController(deps),
  );

  return router;
}

/**
 * Resource-named router for Quotations (`module-registry.ts` mounts it at
 * `/api/v1/quotations`, matching `/api/v1/customers` and `/api/v1/price-lists`;
 * ADR-010 §9). Every route enforces fast-fail permission checks (AUTHZ-003).
 */
export function createQuotationRouter(deps: SalesDependencies): Router {
  const router = Router();
  const checker = deps.authorizationPermissionCheck;

  router.get("/", createPermissionMiddleware(QUOTATION_PERMISSIONS.view, checker), listQuotationsByCompanyController(deps));
  router.post("/", createPermissionMiddleware(QUOTATION_PERMISSIONS.create, checker), createQuotationController(deps));
  router.get("/:quotationUuid", createPermissionMiddleware(QUOTATION_PERMISSIONS.view, checker), getQuotationController(deps));
  router.put("/:quotationUuid", createPermissionMiddleware(QUOTATION_PERMISSIONS.edit, checker), updateQuotationController(deps));
  router.post("/:quotationUuid/send", createPermissionMiddleware(QUOTATION_PERMISSIONS.send, checker), sendQuotationController(deps));
  router.post("/:quotationUuid/accept", createPermissionMiddleware(QUOTATION_PERMISSIONS.respond, checker), acceptQuotationController(deps));
  router.post("/:quotationUuid/reject", createPermissionMiddleware(QUOTATION_PERMISSIONS.respond, checker), rejectQuotationController(deps));
  router.post("/:quotationUuid/expire", createPermissionMiddleware(QUOTATION_PERMISSIONS.respond, checker), expireQuotationController(deps));

  return router;
}

/**
 * Resource-named router for Sales Orders (`module-registry.ts` mounts it at
 * `/api/v1/sales-orders`, matching `/api/v1/customers`, `/api/v1/price-lists`,
 * and `/api/v1/quotations`; ADR-011 §9). Static `/from-quotation` is
 * registered before `/:salesOrderUuid`.
 */
export function createSalesOrderRouter(deps: SalesDependencies): Router {
  const router = Router();
  const checker = deps.authorizationPermissionCheck;

  router.get("/", createPermissionMiddleware(SALES_ORDER_PERMISSIONS.view, checker), listSalesOrdersByCompanyController(deps));
  router.post("/", createPermissionMiddleware(SALES_ORDER_PERMISSIONS.create, checker), createSalesOrderController(deps));
  router.post(
    "/from-quotation",
    createPermissionMiddleware(SALES_ORDER_PERMISSIONS.create, checker),
    createSalesOrderFromQuotationController(deps),
  );
  router.get("/:salesOrderUuid", createPermissionMiddleware(SALES_ORDER_PERMISSIONS.view, checker), getSalesOrderController(deps));
  router.put("/:salesOrderUuid", createPermissionMiddleware(SALES_ORDER_PERMISSIONS.edit, checker), updateSalesOrderController(deps));
  router.post("/:salesOrderUuid/confirm", createPermissionMiddleware(SALES_ORDER_PERMISSIONS.confirm, checker), confirmSalesOrderController(deps));
  router.post("/:salesOrderUuid/cancel", createPermissionMiddleware(SALES_ORDER_PERMISSIONS.cancel, checker), cancelSalesOrderController(deps));

  return router;
}

/** Resource-named router for Deliveries (Ch.49, ADR-012 §6 — mounted at `/api/v1/deliveries`). */
export function createDeliveryRouter(deps: SalesDependencies): Router {
  const router = Router();
  const checker = deps.authorizationPermissionCheck;

  router.get("/", createPermissionMiddleware(DELIVERY_PERMISSIONS.view, checker), listDeliveriesController(deps));
  router.post("/", createPermissionMiddleware(DELIVERY_PERMISSIONS.create, checker), createDeliveryController(deps));
  router.get("/:deliveryUuid", createPermissionMiddleware(DELIVERY_PERMISSIONS.view, checker), getDeliveryController(deps));
  router.post("/:deliveryUuid/dispatch", createPermissionMiddleware(DELIVERY_PERMISSIONS.dispatch, checker), dispatchDeliveryController(deps));
  router.post("/:deliveryUuid/deliver", createPermissionMiddleware(DELIVERY_PERMISSIONS.complete, checker), markDeliveryDeliveredController(deps));

  return router;
}

/** Resource-named router for Sales Invoices (Ch.50, ADR-013 §6 — mounted at `/api/v1/invoices`). No PUT/DELETE (INV-004). */
export function createInvoiceRouter(deps: SalesDependencies): Router {
  const router = Router();
  const checker = deps.authorizationPermissionCheck;

  router.get("/", createPermissionMiddleware(INVOICE_PERMISSIONS.view, checker), listInvoicesController(deps));
  router.post("/", createPermissionMiddleware(INVOICE_PERMISSIONS.create, checker), createInvoiceController(deps));
  router.get("/:invoiceUuid", createPermissionMiddleware(INVOICE_PERMISSIONS.view, checker), getInvoiceController(deps));
  router.post("/:invoiceUuid/post", createPermissionMiddleware(INVOICE_PERMISSIONS.post, checker), postInvoiceController(deps));

  return router;
}

/** Real-dependency router for actual runtime mounting (e.g. `app.use('/api/v1/customers', createDefaultSalesRouter())`) — not used by tests. */
export function createDefaultSalesRouter(): Router {
  return createSalesRouter(createSalesDependencies());
}

/** Real-dependency router for actual runtime mounting at `/api/v1/price-lists` — not used by tests. */
export function createDefaultPriceListRouter(): Router {
  return createPriceListRouter(createSalesDependencies());
}

/** Real-dependency router for actual runtime mounting at `/api/v1/quotations` — not used by tests. */
export function createDefaultQuotationRouter(): Router {
  return createQuotationRouter(createSalesDependencies());
}

/** Real-dependency router for actual runtime mounting at `/api/v1/sales-orders` — not used by tests. */
export function createDefaultSalesOrderRouter(): Router {
  return createSalesOrderRouter(createSalesDependencies());
}

/** Real-dependency router for actual runtime mounting at `/api/v1/deliveries` — not used by tests. */
export function createDefaultDeliveryRouter(): Router {
  return createDeliveryRouter(createSalesDependencies());
}

/** Resource-named router for Credit Notes (Ch.51, ADR-014 §5 — mounted at `/api/v1/credit-notes`). No PUT/DELETE (immutable). */
export function createCreditNoteRouter(deps: SalesDependencies): Router {
  const router = Router();
  const checker = deps.authorizationPermissionCheck;

  router.get("/", createPermissionMiddleware(CREDIT_NOTE_PERMISSIONS.view, checker), listCreditNotesController(deps));
  router.post("/", createPermissionMiddleware(CREDIT_NOTE_PERMISSIONS.create, checker), createCreditNoteController(deps));
  router.get("/:creditNoteUuid", createPermissionMiddleware(CREDIT_NOTE_PERMISSIONS.view, checker), getCreditNoteController(deps));
  router.post("/:creditNoteUuid/post", createPermissionMiddleware(CREDIT_NOTE_PERMISSIONS.post, checker), postCreditNoteController(deps));
  router.post("/:creditNoteUuid/apply", createPermissionMiddleware(CREDIT_NOTE_PERMISSIONS.apply, checker), applyCreditNoteController(deps));

  return router;
}

/** Real-dependency router for actual runtime mounting at `/api/v1/invoices` — not used by tests. */
export function createDefaultInvoiceRouter(): Router {
  return createInvoiceRouter(createSalesDependencies());
}

/** Resource-named router for Sales Returns (Ch.52, ADR-015 §6 — mounted at `/api/v1/sales-returns`). */
export function createSalesReturnRouter(deps: SalesDependencies): Router {
  const router = Router();
  const checker = deps.authorizationPermissionCheck;

  router.get("/", createPermissionMiddleware(SALES_RETURN_PERMISSIONS.view, checker), listSalesReturnsController(deps));
  router.post("/", createPermissionMiddleware(SALES_RETURN_PERMISSIONS.create, checker), createSalesReturnController(deps));
  router.get("/:salesReturnUuid", createPermissionMiddleware(SALES_RETURN_PERMISSIONS.view, checker), getSalesReturnController(deps));
  router.post("/:salesReturnUuid/approve", createPermissionMiddleware(SALES_RETURN_PERMISSIONS.approve, checker), approveSalesReturnController(deps));
  router.post("/:salesReturnUuid/receive", createPermissionMiddleware(SALES_RETURN_PERMISSIONS.receive, checker), receiveSalesReturnController(deps));
  router.post("/:salesReturnUuid/inspect", createPermissionMiddleware(SALES_RETURN_PERMISSIONS.inspect, checker), inspectSalesReturnController(deps));
  router.post("/:salesReturnUuid/complete", createPermissionMiddleware(SALES_RETURN_PERMISSIONS.complete, checker), completeSalesReturnController(deps));

  return router;
}

/** Real-dependency router for actual runtime mounting at `/api/v1/credit-notes` — not used by tests. */
export function createDefaultCreditNoteRouter(): Router {
  return createCreditNoteRouter(createSalesDependencies());
}

/** Resource-named router for Collections (Ch.53, ADR-016 §5 — mounted at `/api/v1/collections`). Static `/ar-aging` precedes `/:collectionUuid`. */
export function createCollectionRouter(deps: SalesDependencies): Router {
  const router = Router();
  const checker = deps.authorizationPermissionCheck;

  router.get("/ar-aging", createPermissionMiddleware(COLLECTION_PERMISSIONS.view, checker), getArAgingController(deps));
  router.get("/", createPermissionMiddleware(COLLECTION_PERMISSIONS.view, checker), listCollectionsController(deps));
  router.post("/", createPermissionMiddleware(COLLECTION_PERMISSIONS.create, checker), createCollectionController(deps));
  router.get("/:collectionUuid", createPermissionMiddleware(COLLECTION_PERMISSIONS.view, checker), getCollectionController(deps));
  router.post("/:collectionUuid/allocations", createPermissionMiddleware(COLLECTION_PERMISSIONS.allocate, checker), allocateCollectionController(deps));

  return router;
}

/** Real-dependency router for actual runtime mounting at `/api/v1/sales-returns` — not used by tests. */
export function createDefaultSalesReturnRouter(): Router {
  return createSalesReturnRouter(createSalesDependencies());
}

/** Real-dependency router for actual runtime mounting at `/api/v1/collections` — not used by tests. */
export function createDefaultCollectionRouter(): Router {
  return createCollectionRouter(createSalesDependencies());
}
