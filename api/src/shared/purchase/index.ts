import { Router } from "express";
import { createPermissionMiddleware } from "../../common/middleware/permission.middleware";
import { PurchaseDependencies, createPurchaseDependencies } from "./business/purchase.composition";
import { VENDOR_PERMISSIONS } from "./business/vendor-authorization";
import { PURCHASE_REQUEST_PERMISSIONS } from "./business/purchase-request-authorization";
import { PURCHASE_ORDER_PERMISSIONS } from "./business/purchase-order-authorization";
import {
  createVendorController,
  getVendorController,
  listVendorsController,
  qualifyVendorController,
  updateVendorBankingController,
  updateVendorController,
  updateVendorStatusController,
} from "./presentation/controllers/v1/vendor.controller";
import {
  approvePurchaseRequestController,
  createPurchaseRequestController,
  getPurchaseRequestController,
  listPurchaseRequestsController,
  rejectPurchaseRequestController,
  submitPurchaseRequestController,
  updatePurchaseRequestController,
} from "./presentation/controllers/v1/purchase-request.controller";
import {
  cancelPurchaseOrderController,
  confirmPurchaseOrderController,
  createPurchaseOrderController,
  createPurchaseOrderFromRequestController,
  getPurchaseOrderController,
  listPurchaseOrdersController,
  updatePurchaseOrderController,
} from "./presentation/controllers/v1/purchase-order.controller";

/** Resource-named router for Vendors (Ch.54, ADR-017 — mounted at `/api/v1/vendors`). No DELETE route (VEN-002). */
export function createVendorRouter(deps: PurchaseDependencies): Router {
  const router = Router();
  const checker = deps.authorizationPermissionCheck;

  router.get("/", createPermissionMiddleware(VENDOR_PERMISSIONS.view, checker), listVendorsController(deps));
  router.post("/", createPermissionMiddleware(VENDOR_PERMISSIONS.create, checker), createVendorController(deps));
  router.get("/:vendorUuid", createPermissionMiddleware(VENDOR_PERMISSIONS.view, checker), getVendorController(deps));
  router.put("/:vendorUuid", createPermissionMiddleware(VENDOR_PERMISSIONS.edit, checker), updateVendorController(deps));
  router.post("/:vendorUuid/qualify", createPermissionMiddleware(VENDOR_PERMISSIONS.qualify, checker), qualifyVendorController(deps));
  router.put("/:vendorUuid/status", createPermissionMiddleware(VENDOR_PERMISSIONS.edit, checker), updateVendorStatusController(deps));
  router.put("/:vendorUuid/banking", createPermissionMiddleware(VENDOR_PERMISSIONS.editBanking, checker), updateVendorBankingController(deps));

  return router;
}

/** Resource-named router for Purchase Requests (Ch.55, ADR-018 — mounted at `/api/v1/purchase-requests`). */
export function createPurchaseRequestRouter(deps: PurchaseDependencies): Router {
  const router = Router();
  const checker = deps.authorizationPermissionCheck;

  router.get("/", createPermissionMiddleware(PURCHASE_REQUEST_PERMISSIONS.view, checker), listPurchaseRequestsController(deps));
  router.post("/", createPermissionMiddleware(PURCHASE_REQUEST_PERMISSIONS.create, checker), createPurchaseRequestController(deps));
  router.get("/:purchaseRequestUuid", createPermissionMiddleware(PURCHASE_REQUEST_PERMISSIONS.view, checker), getPurchaseRequestController(deps));
  router.put("/:purchaseRequestUuid", createPermissionMiddleware(PURCHASE_REQUEST_PERMISSIONS.edit, checker), updatePurchaseRequestController(deps));
  router.post("/:purchaseRequestUuid/submit", createPermissionMiddleware(PURCHASE_REQUEST_PERMISSIONS.submit, checker), submitPurchaseRequestController(deps));
  router.post("/:purchaseRequestUuid/approve", createPermissionMiddleware(PURCHASE_REQUEST_PERMISSIONS.approve, checker), approvePurchaseRequestController(deps));
  router.post("/:purchaseRequestUuid/reject", createPermissionMiddleware(PURCHASE_REQUEST_PERMISSIONS.approve, checker), rejectPurchaseRequestController(deps));

  return router;
}

export function createDefaultVendorRouter(): Router {
  return createVendorRouter(createPurchaseDependencies());
}

/** Resource-named router for Purchase Orders (Ch.56, ADR-019 — mounted at `/api/v1/purchase-orders`). Static `/from-request` precedes `/:purchaseOrderUuid`. */
export function createPurchaseOrderRouter(deps: PurchaseDependencies): Router {
  const router = Router();
  const checker = deps.authorizationPermissionCheck;

  router.get("/", createPermissionMiddleware(PURCHASE_ORDER_PERMISSIONS.view, checker), listPurchaseOrdersController(deps));
  router.post("/", createPermissionMiddleware(PURCHASE_ORDER_PERMISSIONS.create, checker), createPurchaseOrderController(deps));
  router.post("/from-request", createPermissionMiddleware(PURCHASE_ORDER_PERMISSIONS.create, checker), createPurchaseOrderFromRequestController(deps));
  router.get("/:purchaseOrderUuid", createPermissionMiddleware(PURCHASE_ORDER_PERMISSIONS.view, checker), getPurchaseOrderController(deps));
  router.put("/:purchaseOrderUuid", createPermissionMiddleware(PURCHASE_ORDER_PERMISSIONS.edit, checker), updatePurchaseOrderController(deps));
  router.post("/:purchaseOrderUuid/confirm", createPermissionMiddleware(PURCHASE_ORDER_PERMISSIONS.confirm, checker), confirmPurchaseOrderController(deps));
  router.post("/:purchaseOrderUuid/cancel", createPermissionMiddleware(PURCHASE_ORDER_PERMISSIONS.cancel, checker), cancelPurchaseOrderController(deps));

  return router;
}

export function createDefaultPurchaseRequestRouter(): Router {
  return createPurchaseRequestRouter(createPurchaseDependencies());
}

export function createDefaultPurchaseOrderRouter(): Router {
  return createPurchaseOrderRouter(createPurchaseDependencies());
}
