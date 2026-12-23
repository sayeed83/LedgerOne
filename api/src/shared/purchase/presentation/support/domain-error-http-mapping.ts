import {
  DomainError,
  InvalidVendorBankingError,
  InvalidVendorStatusTransitionError,
  PermissionDeniedError,
  VendorAlreadyExistsError,
  VendorNotFoundError,
  PurchaseRequestNotFoundError,
  PurchaseRequestAlreadyExistsError,
  InvalidPurchaseRequestLineError,
  InvalidPurchaseRequestStatusTransitionError,
  PurchaseRequestSelfApprovalError,
  PurchaseOrderNotFoundError,
  PurchaseOrderAlreadyExistsError,
  VendorNotActiveError,
  PurchaseRequestNotConvertibleError,
  InvalidPurchaseOrderLineError,
  InvalidPurchaseOrderDeliveryDateError,
  InvalidPurchaseOrderStatusTransitionError,
  PurchaseOrderSelfApprovalError,
  GoodsReceiptNotFoundError,
  GoodsReceiptAlreadyExistsError,
  GoodsReceiptOrderNotEligibleError,
  GoodsReceiptQuantityExceedsRemainingError,
  InvalidGoodsReceiptLineError,
  InvalidGoodsReceiptStatusTransitionError,
  GoodsReceiptInspectionMismatchError,
  GoodsReceiptStockReceiptFailedError,
  PurchaseInvoiceNotFoundError,
  PurchaseInvoiceAlreadyExistsError,
  PurchaseInvoiceOrderNotEligibleError,
  InvalidPurchaseInvoiceLineError,
  InvalidPurchaseInvoiceStatusTransitionError,
  PurchaseInvoiceNotMatchedError,
  PurchaseInvoicePostingFailedError,
  DebitNoteNotFoundError,
  DebitNoteAlreadyExistsError,
  DebitNoteInvoiceNotEligibleError,
  DebitNoteExceedsInvoiceBalanceError,
  DebitNoteQuantityExceedsInvoiceLineError,
  InvalidDebitNoteLineError,
  InvalidDebitNoteStatusTransitionError,
  DebitNotePostingFailedError,
  PurchaseReturnNotFoundError,
  PurchaseReturnAlreadyExistsError,
  PurchaseReturnReceiptNotEligibleError,
  PurchaseReturnQuantityExceedsRemainingError,
  InvalidPurchaseReturnLineError,
  InvalidPurchaseReturnStatusTransitionError,
  PurchaseReturnStockIssueFailedError,
  PurchaseReturnInvoiceRequiredError,
} from "../../business/purchase-errors";

export interface HttpErrorMapping {
  status: number;
  code: string;
}

export function mapDomainErrorToHttp(error: DomainError): HttpErrorMapping {
  if (error instanceof PermissionDeniedError) {
    return { status: 403, code: "AUTHZ_PERMISSION_DENIED" };
  }
  if (error instanceof VendorNotFoundError) {
    return { status: 404, code: "PRC_VENDOR_NOT_FOUND" };
  }
  if (error instanceof VendorAlreadyExistsError) {
    return { status: 409, code: "PRC_VENDOR_ALREADY_EXISTS" };
  }
  if (error instanceof InvalidVendorStatusTransitionError) {
    return { status: 409, code: "PRC_INVALID_VENDOR_STATUS_TRANSITION" };
  }
  if (error instanceof InvalidVendorBankingError) {
    return { status: 422, code: "PRC_INVALID_VENDOR_BANKING" };
  }
  if (error instanceof PurchaseRequestNotFoundError) {
    return { status: 404, code: "PRC_PURCHASE_REQUEST_NOT_FOUND" };
  }
  if (error instanceof PurchaseRequestAlreadyExistsError) {
    return { status: 409, code: "PRC_PURCHASE_REQUEST_ALREADY_EXISTS" };
  }
  if (error instanceof InvalidPurchaseRequestStatusTransitionError) {
    return { status: 409, code: "PRC_INVALID_PURCHASE_REQUEST_STATUS_TRANSITION" };
  }
  if (error instanceof PurchaseRequestSelfApprovalError) {
    return { status: 403, code: "PRC_PURCHASE_REQUEST_SELF_APPROVAL" };
  }
  if (error instanceof InvalidPurchaseRequestLineError) {
    return { status: 422, code: "PRC_INVALID_PURCHASE_REQUEST_LINE" };
  }
  if (error instanceof PurchaseOrderNotFoundError) {
    return { status: 404, code: "PRC_PURCHASE_ORDER_NOT_FOUND" };
  }
  if (error instanceof PurchaseOrderAlreadyExistsError) {
    return { status: 409, code: "PRC_PURCHASE_ORDER_ALREADY_EXISTS" };
  }
  if (error instanceof InvalidPurchaseOrderStatusTransitionError) {
    return { status: 409, code: "PRC_INVALID_PURCHASE_ORDER_STATUS_TRANSITION" };
  }
  if (error instanceof PurchaseRequestNotConvertibleError) {
    return { status: 409, code: "PRC_PURCHASE_REQUEST_NOT_CONVERTIBLE" };
  }
  if (error instanceof VendorNotActiveError) {
    return { status: 422, code: "PRC_VENDOR_NOT_ACTIVE" };
  }
  if (error instanceof PurchaseOrderSelfApprovalError) {
    return { status: 403, code: "PRC_PURCHASE_ORDER_SELF_APPROVAL" };
  }
  if (error instanceof InvalidPurchaseOrderLineError) {
    return { status: 422, code: "PRC_INVALID_PURCHASE_ORDER_LINE" };
  }
  if (error instanceof InvalidPurchaseOrderDeliveryDateError) {
    return { status: 422, code: "PRC_INVALID_PURCHASE_ORDER_DELIVERY_DATE" };
  }
  if (error instanceof GoodsReceiptNotFoundError) {
    return { status: 404, code: "PRC_GOODS_RECEIPT_NOT_FOUND" };
  }
  if (error instanceof GoodsReceiptAlreadyExistsError) {
    return { status: 409, code: "PRC_GOODS_RECEIPT_ALREADY_EXISTS" };
  }
  if (error instanceof GoodsReceiptOrderNotEligibleError) {
    return { status: 409, code: "PRC_GOODS_RECEIPT_ORDER_NOT_ELIGIBLE" };
  }
  if (error instanceof InvalidGoodsReceiptStatusTransitionError) {
    return { status: 409, code: "PRC_INVALID_GOODS_RECEIPT_STATUS_TRANSITION" };
  }
  if (error instanceof GoodsReceiptStockReceiptFailedError) {
    return { status: 409, code: "PRC_GOODS_RECEIPT_STOCK_FAILED" };
  }
  if (error instanceof GoodsReceiptQuantityExceedsRemainingError) {
    return { status: 422, code: "PRC_GOODS_RECEIPT_QUANTITY_EXCEEDS_REMAINING" };
  }
  if (error instanceof GoodsReceiptInspectionMismatchError) {
    return { status: 422, code: "PRC_GOODS_RECEIPT_INSPECTION_MISMATCH" };
  }
  if (error instanceof InvalidGoodsReceiptLineError) {
    return { status: 422, code: "PRC_INVALID_GOODS_RECEIPT_LINE" };
  }
  if (error instanceof PurchaseInvoiceNotFoundError) {
    return { status: 404, code: "PRC_PURCHASE_INVOICE_NOT_FOUND" };
  }
  if (error instanceof PurchaseInvoiceAlreadyExistsError) {
    return { status: 409, code: "PRC_PURCHASE_INVOICE_ALREADY_EXISTS" };
  }
  if (error instanceof PurchaseInvoiceOrderNotEligibleError) {
    return { status: 409, code: "PRC_PURCHASE_INVOICE_ORDER_NOT_ELIGIBLE" };
  }
  if (error instanceof InvalidPurchaseInvoiceStatusTransitionError) {
    return { status: 409, code: "PRC_INVALID_PURCHASE_INVOICE_STATUS_TRANSITION" };
  }
  if (error instanceof PurchaseInvoiceNotMatchedError) {
    return { status: 409, code: "PRC_PURCHASE_INVOICE_NOT_MATCHED" };
  }
  if (error instanceof PurchaseInvoicePostingFailedError) {
    return { status: 422, code: "PRC_PURCHASE_INVOICE_POSTING_FAILED" };
  }
  if (error instanceof InvalidPurchaseInvoiceLineError) {
    return { status: 422, code: "PRC_INVALID_PURCHASE_INVOICE_LINE" };
  }
  if (error instanceof DebitNoteNotFoundError) {
    return { status: 404, code: "PRC_DEBIT_NOTE_NOT_FOUND" };
  }
  if (error instanceof DebitNoteAlreadyExistsError) {
    return { status: 409, code: "PRC_DEBIT_NOTE_ALREADY_EXISTS" };
  }
  if (error instanceof DebitNoteInvoiceNotEligibleError) {
    return { status: 409, code: "PRC_DEBIT_NOTE_INVOICE_NOT_ELIGIBLE" };
  }
  if (error instanceof InvalidDebitNoteStatusTransitionError) {
    return { status: 409, code: "PRC_INVALID_DEBIT_NOTE_STATUS_TRANSITION" };
  }
  if (error instanceof DebitNoteExceedsInvoiceBalanceError) {
    return { status: 422, code: "PRC_DEBIT_NOTE_EXCEEDS_INVOICE_BALANCE" };
  }
  if (error instanceof DebitNoteQuantityExceedsInvoiceLineError) {
    return { status: 422, code: "PRC_DEBIT_NOTE_QUANTITY_EXCEEDS_INVOICE_LINE" };
  }
  if (error instanceof InvalidDebitNoteLineError) {
    return { status: 422, code: "PRC_INVALID_DEBIT_NOTE_LINE" };
  }
  if (error instanceof DebitNotePostingFailedError) {
    return { status: 422, code: "PRC_DEBIT_NOTE_POSTING_FAILED" };
  }
  if (error instanceof PurchaseReturnNotFoundError) {
    return { status: 404, code: "PRC_PURCHASE_RETURN_NOT_FOUND" };
  }
  if (error instanceof PurchaseReturnAlreadyExistsError) {
    return { status: 409, code: "PRC_PURCHASE_RETURN_ALREADY_EXISTS" };
  }
  if (error instanceof PurchaseReturnReceiptNotEligibleError) {
    return { status: 409, code: "PRC_PURCHASE_RETURN_RECEIPT_NOT_ELIGIBLE" };
  }
  if (error instanceof InvalidPurchaseReturnStatusTransitionError) {
    return { status: 409, code: "PRC_INVALID_PURCHASE_RETURN_STATUS_TRANSITION" };
  }
  if (error instanceof PurchaseReturnStockIssueFailedError) {
    return { status: 409, code: "PRC_PURCHASE_RETURN_STOCK_ISSUE_FAILED" };
  }
  if (error instanceof PurchaseReturnQuantityExceedsRemainingError) {
    return { status: 422, code: "PRC_PURCHASE_RETURN_QUANTITY_EXCEEDS_REMAINING" };
  }
  if (error instanceof PurchaseReturnInvoiceRequiredError) {
    return { status: 422, code: "PRC_PURCHASE_RETURN_INVOICE_REQUIRED" };
  }
  if (error instanceof InvalidPurchaseReturnLineError) {
    return { status: 422, code: "PRC_INVALID_PURCHASE_RETURN_LINE" };
  }
  return { status: 422, code: "PRC_DOMAIN_ERROR" };
}
