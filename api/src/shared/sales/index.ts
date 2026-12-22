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

/** Real-dependency router for actual runtime mounting (e.g. `app.use('/api/v1/customers', createDefaultSalesRouter())`) — not used by tests. */
export function createDefaultSalesRouter(): Router {
  return createSalesRouter(createSalesDependencies());
}

/** Real-dependency router for actual runtime mounting at `/api/v1/price-lists` — not used by tests. */
export function createDefaultPriceListRouter(): Router {
  return createPriceListRouter(createSalesDependencies());
}
