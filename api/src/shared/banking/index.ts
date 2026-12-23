import { Router } from "express";
import { createPermissionMiddleware } from "../../common/middleware/permission.middleware";
import { BANK_ACCOUNT_PERMISSIONS } from "./business/bank-account-authorization";
import { RECEIPT_PERMISSIONS } from "./business/receipt-authorization";
import { PAYMENT_PERMISSIONS } from "./business/payment-authorization";
import { RECONCILIATION_PERMISSIONS } from "./business/bank-reconciliation-authorization";
import { CHEQUE_PERMISSIONS } from "./business/cheque-authorization";
import { BankingDependencies, createBankingDependencies } from "./business/banking.composition";
import {
  createBankAccountController,
  deactivateBankAccountController,
  getBankAccountController,
  listBankAccountsController,
  updateBankAccountController,
} from "./presentation/controllers/v1/bank-account.controller";
import {
  createReceiptController,
  getReceiptController,
  listReceiptsController,
  postReceiptController,
} from "./presentation/controllers/v1/receipt.controller";
import {
  approvePaymentController,
  createPaymentController,
  getPaymentController,
  listPaymentsController,
  postPaymentController,
  rejectPaymentController,
  submitPaymentController,
} from "./presentation/controllers/v1/payment.controller";
import {
  completeReconciliationController,
  createReconciliationController,
  getReconciliationController,
  listReconciliationsController,
  matchReconciliationController,
  postReconciliationAdjustmentController,
} from "./presentation/controllers/v1/bank-reconciliation.controller";
import {
  bounceChequeController,
  cancelChequeController,
  clearChequeController,
  createChequeController,
  getChequeController,
  listChequesController,
} from "./presentation/controllers/v1/cheque.controller";

/** Resource-named router for Bank Accounts (Ch.61, ADR-024 — mounted at `/api/v1/bank-accounts`). No DELETE route (BNK-002). */
export function createBankAccountRouter(deps: BankingDependencies): Router {
  const router = Router();
  const checker = deps.authorizationPermissionCheck;

  router.get("/", createPermissionMiddleware(BANK_ACCOUNT_PERMISSIONS.view, checker), listBankAccountsController(deps));
  router.post("/", createPermissionMiddleware(BANK_ACCOUNT_PERMISSIONS.create, checker), createBankAccountController(deps));
  router.get("/:bankAccountUuid", createPermissionMiddleware(BANK_ACCOUNT_PERMISSIONS.view, checker), getBankAccountController(deps));
  router.put("/:bankAccountUuid", createPermissionMiddleware(BANK_ACCOUNT_PERMISSIONS.edit, checker), updateBankAccountController(deps));
  router.post("/:bankAccountUuid/deactivate", createPermissionMiddleware(BANK_ACCOUNT_PERMISSIONS.deactivate, checker), deactivateBankAccountController(deps));

  return router;
}

export function createDefaultBankAccountRouter(): Router {
  return createBankAccountRouter(createBankingDependencies());
}

/** Resource-named router for Receipts (Ch.62, ADR-025 — mounted at `/api/v1/receipts`). */
export function createReceiptRouter(deps: BankingDependencies): Router {
  const router = Router();
  const checker = deps.authorizationPermissionCheck;

  router.get("/", createPermissionMiddleware(RECEIPT_PERMISSIONS.view, checker), listReceiptsController(deps));
  router.post("/", createPermissionMiddleware(RECEIPT_PERMISSIONS.create, checker), createReceiptController(deps));
  router.get("/:receiptUuid", createPermissionMiddleware(RECEIPT_PERMISSIONS.view, checker), getReceiptController(deps));
  router.post("/:receiptUuid/post", createPermissionMiddleware(RECEIPT_PERMISSIONS.post, checker), postReceiptController(deps));

  return router;
}

export function createDefaultReceiptRouter(): Router {
  return createReceiptRouter(createBankingDependencies());
}

/** Resource-named router for Payments (Ch.63, ADR-026 — mounted at `/api/v1/payments`). */
export function createPaymentRouter(deps: BankingDependencies): Router {
  const router = Router();
  const checker = deps.authorizationPermissionCheck;

  router.get("/", createPermissionMiddleware(PAYMENT_PERMISSIONS.view, checker), listPaymentsController(deps));
  router.post("/", createPermissionMiddleware(PAYMENT_PERMISSIONS.create, checker), createPaymentController(deps));
  router.get("/:paymentUuid", createPermissionMiddleware(PAYMENT_PERMISSIONS.view, checker), getPaymentController(deps));
  router.post("/:paymentUuid/submit", createPermissionMiddleware(PAYMENT_PERMISSIONS.submit, checker), submitPaymentController(deps));
  router.post("/:paymentUuid/approve", createPermissionMiddleware(PAYMENT_PERMISSIONS.approve, checker), approvePaymentController(deps));
  router.post("/:paymentUuid/reject", createPermissionMiddleware(PAYMENT_PERMISSIONS.approve, checker), rejectPaymentController(deps));
  router.post("/:paymentUuid/post", createPermissionMiddleware(PAYMENT_PERMISSIONS.post, checker), postPaymentController(deps));

  return router;
}

export function createDefaultPaymentRouter(): Router {
  return createPaymentRouter(createBankingDependencies());
}

/** Resource-named router for Bank Reconciliations (Ch.64, ADR-027 — mounted at `/api/v1/bank-reconciliations`). */
export function createBankReconciliationRouter(deps: BankingDependencies): Router {
  const router = Router();
  const checker = deps.authorizationPermissionCheck;

  router.get("/", createPermissionMiddleware(RECONCILIATION_PERMISSIONS.view, checker), listReconciliationsController(deps));
  router.post("/", createPermissionMiddleware(RECONCILIATION_PERMISSIONS.create, checker), createReconciliationController(deps));
  router.get("/:reconciliationUuid", createPermissionMiddleware(RECONCILIATION_PERMISSIONS.view, checker), getReconciliationController(deps));
  router.post("/:reconciliationUuid/match", createPermissionMiddleware(RECONCILIATION_PERMISSIONS.match, checker), matchReconciliationController(deps));
  router.post(
    "/:reconciliationUuid/lines/:lineUuid/post-adjustment",
    createPermissionMiddleware(RECONCILIATION_PERMISSIONS.match, checker),
    postReconciliationAdjustmentController(deps),
  );
  router.post("/:reconciliationUuid/complete", createPermissionMiddleware(RECONCILIATION_PERMISSIONS.complete, checker), completeReconciliationController(deps));

  return router;
}

export function createDefaultBankReconciliationRouter(): Router {
  return createBankReconciliationRouter(createBankingDependencies());
}

/** Resource-named router for Cheques (Ch.65, ADR-028 — mounted at `/api/v1/cheques`). */
export function createChequeRouter(deps: BankingDependencies): Router {
  const router = Router();
  const checker = deps.authorizationPermissionCheck;

  router.get("/", createPermissionMiddleware(CHEQUE_PERMISSIONS.view, checker), listChequesController(deps));
  router.post("/", createPermissionMiddleware(CHEQUE_PERMISSIONS.create, checker), createChequeController(deps));
  router.get("/:chequeUuid", createPermissionMiddleware(CHEQUE_PERMISSIONS.view, checker), getChequeController(deps));
  router.post("/:chequeUuid/clear", createPermissionMiddleware(CHEQUE_PERMISSIONS.clear, checker), clearChequeController(deps));
  router.post("/:chequeUuid/bounce", createPermissionMiddleware(CHEQUE_PERMISSIONS.bounce, checker), bounceChequeController(deps));
  router.post("/:chequeUuid/cancel", createPermissionMiddleware(CHEQUE_PERMISSIONS.cancel, checker), cancelChequeController(deps));

  return router;
}

export function createDefaultChequeRouter(): Router {
  return createChequeRouter(createBankingDependencies());
}
