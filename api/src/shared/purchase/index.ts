import { Router } from "express";
import { createPermissionMiddleware } from "../../common/middleware/permission.middleware";
import { PurchaseDependencies, createPurchaseDependencies } from "./business/purchase.composition";
import { VENDOR_PERMISSIONS } from "./business/vendor-authorization";
import { PURCHASE_REQUEST_PERMISSIONS } from "./business/purchase-request-authorization";
import { PURCHASE_ORDER_PERMISSIONS } from "./business/purchase-order-authorization";
import { GOODS_RECEIPT_PERMISSIONS } from "./business/goods-receipt-authorization";
import { PURCHASE_INVOICE_PERMISSIONS } from "./business/purchase-invoice-authorization";
import { DEBIT_NOTE_PERMISSIONS } from "./business/debit-note-authorization";
import { PURCHASE_RETURN_PERMISSIONS } from "./business/purchase-return-authorization";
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
import {
  acceptGoodsReceiptController,
  createGoodsReceiptController,
  getGoodsReceiptController,
  inspectGoodsReceiptController,
  listGoodsReceiptsController,
} from "./presentation/controllers/v1/goods-receipt.controller";
import {
  createPurchaseInvoiceController,
  getPurchaseInvoiceController,
  listPurchaseInvoicesController,
  matchPurchaseInvoiceController,
  postPurchaseInvoiceController,
} from "./presentation/controllers/v1/purchase-invoice.controller";
import {
  applyDebitNoteController,
  createDebitNoteController,
  getDebitNoteController,
  listDebitNotesController,
  postDebitNoteController,
} from "./presentation/controllers/v1/debit-note.controller";
import {
  completePurchaseReturnController,
  createPurchaseReturnController,
  getPurchaseReturnController,
  listPurchaseReturnsController,
  shipPurchaseReturnController,
} from "./presentation/controllers/v1/purchase-return.controller";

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

/** Resource-named router for Goods Receipts (Ch.57, ADR-020 — mounted at `/api/v1/goods-receipts`). */
export function createGoodsReceiptRouter(deps: PurchaseDependencies): Router {
  const router = Router();
  const checker = deps.authorizationPermissionCheck;

  router.get("/", createPermissionMiddleware(GOODS_RECEIPT_PERMISSIONS.view, checker), listGoodsReceiptsController(deps));
  router.post("/", createPermissionMiddleware(GOODS_RECEIPT_PERMISSIONS.create, checker), createGoodsReceiptController(deps));
  router.get("/:goodsReceiptUuid", createPermissionMiddleware(GOODS_RECEIPT_PERMISSIONS.view, checker), getGoodsReceiptController(deps));
  router.post("/:goodsReceiptUuid/inspect", createPermissionMiddleware(GOODS_RECEIPT_PERMISSIONS.inspect, checker), inspectGoodsReceiptController(deps));
  router.post("/:goodsReceiptUuid/accept", createPermissionMiddleware(GOODS_RECEIPT_PERMISSIONS.accept, checker), acceptGoodsReceiptController(deps));

  return router;
}

export function createDefaultPurchaseOrderRouter(): Router {
  return createPurchaseOrderRouter(createPurchaseDependencies());
}

/** Resource-named router for Purchase Invoices (Ch.58, ADR-021 — mounted at `/api/v1/purchase-invoices`). No PUT/DELETE (PIV-004). */
export function createPurchaseInvoiceRouter(deps: PurchaseDependencies): Router {
  const router = Router();
  const checker = deps.authorizationPermissionCheck;

  router.get("/", createPermissionMiddleware(PURCHASE_INVOICE_PERMISSIONS.view, checker), listPurchaseInvoicesController(deps));
  router.post("/", createPermissionMiddleware(PURCHASE_INVOICE_PERMISSIONS.create, checker), createPurchaseInvoiceController(deps));
  router.get("/:purchaseInvoiceUuid", createPermissionMiddleware(PURCHASE_INVOICE_PERMISSIONS.view, checker), getPurchaseInvoiceController(deps));
  router.post("/:purchaseInvoiceUuid/match", createPermissionMiddleware(PURCHASE_INVOICE_PERMISSIONS.match, checker), matchPurchaseInvoiceController(deps));
  router.post("/:purchaseInvoiceUuid/post", createPermissionMiddleware(PURCHASE_INVOICE_PERMISSIONS.post, checker), postPurchaseInvoiceController(deps));

  return router;
}

export function createDefaultGoodsReceiptRouter(): Router {
  return createGoodsReceiptRouter(createPurchaseDependencies());
}

export function createDefaultPurchaseInvoiceRouter(): Router {
  return createPurchaseInvoiceRouter(createPurchaseDependencies());
}

/** Resource-named router for Debit Notes (Ch.59, ADR-022 — mounted at `/api/v1/debit-notes`). No PUT/DELETE (PIV-004). */
export function createDebitNoteRouter(deps: PurchaseDependencies): Router {
  const router = Router();
  const checker = deps.authorizationPermissionCheck;

  router.get("/", createPermissionMiddleware(DEBIT_NOTE_PERMISSIONS.view, checker), listDebitNotesController(deps));
  router.post("/", createPermissionMiddleware(DEBIT_NOTE_PERMISSIONS.create, checker), createDebitNoteController(deps));
  router.get("/:debitNoteUuid", createPermissionMiddleware(DEBIT_NOTE_PERMISSIONS.view, checker), getDebitNoteController(deps));
  router.post("/:debitNoteUuid/post", createPermissionMiddleware(DEBIT_NOTE_PERMISSIONS.post, checker), postDebitNoteController(deps));
  router.post("/:debitNoteUuid/apply", createPermissionMiddleware(DEBIT_NOTE_PERMISSIONS.apply, checker), applyDebitNoteController(deps));

  return router;
}

export function createDefaultDebitNoteRouter(): Router {
  return createDebitNoteRouter(createPurchaseDependencies());
}

/** Resource-named router for Purchase Returns (Ch.60, ADR-023 — mounted at `/api/v1/purchase-returns`). */
export function createPurchaseReturnRouter(deps: PurchaseDependencies): Router {
  const router = Router();
  const checker = deps.authorizationPermissionCheck;

  router.get("/", createPermissionMiddleware(PURCHASE_RETURN_PERMISSIONS.view, checker), listPurchaseReturnsController(deps));
  router.post("/", createPermissionMiddleware(PURCHASE_RETURN_PERMISSIONS.create, checker), createPurchaseReturnController(deps));
  router.get("/:purchaseReturnUuid", createPermissionMiddleware(PURCHASE_RETURN_PERMISSIONS.view, checker), getPurchaseReturnController(deps));
  router.post("/:purchaseReturnUuid/ship", createPermissionMiddleware(PURCHASE_RETURN_PERMISSIONS.ship, checker), shipPurchaseReturnController(deps));
  router.post("/:purchaseReturnUuid/complete", createPermissionMiddleware(PURCHASE_RETURN_PERMISSIONS.complete, checker), completePurchaseReturnController(deps));

  return router;
}

export function createDefaultPurchaseReturnRouter(): Router {
  return createPurchaseReturnRouter(createPurchaseDependencies());
}
