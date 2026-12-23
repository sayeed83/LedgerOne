/** Typed error hierarchy for the Purchase module (05_CODING_STANDARDS.md Ch.18.3). */
export abstract class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = this.constructor.name;
  }
}

export class PermissionDeniedError extends DomainError {
  constructor(public readonly userUuid: string, public readonly permissionKey: string) {
    super(`User '${userUuid}' does not have permission '${permissionKey}'.`);
  }
}

export class VendorNotFoundError extends DomainError {
  constructor(identifier: string) {
    super(`Vendor '${identifier}' was not found.`);
  }
}

export class VendorAlreadyExistsError extends DomainError {
  constructor(public readonly companyUuid: string, public readonly vendorName: string) {
    super(`Vendor '${vendorName}' already exists for Company '${companyUuid}'.`);
  }
}

export class InvalidVendorStatusTransitionError extends DomainError {
  constructor(public readonly fromStatus: string, public readonly toStatus: string) {
    super(`Cannot transition Vendor from '${fromStatus}' to '${toStatus}'.`);
  }
}

export class InvalidVendorBankingError extends DomainError {
  constructor(message: string) {
    super(message);
  }
}

export class PurchaseRequestNotFoundError extends DomainError {
  constructor(identifier: string) {
    super(`Purchase Request '${identifier}' was not found.`);
  }
}

export class PurchaseRequestAlreadyExistsError extends DomainError {
  constructor(public readonly companyUuid: string, public readonly requestNumber: string) {
    super(`Purchase Request '${requestNumber}' already exists for Company '${companyUuid}'.`);
  }
}

export class InvalidPurchaseRequestLineError extends DomainError {
  constructor(message: string) {
    super(message);
  }
}

export class InvalidPurchaseRequestStatusTransitionError extends DomainError {
  constructor(public readonly fromStatus: string, public readonly toStatus: string) {
    super(`Cannot transition Purchase Request from '${fromStatus}' to '${toStatus}'.`);
  }
}

export class PurchaseRequestSelfApprovalError extends DomainError {
  constructor(public readonly userUuid: string) {
    super(`Requester '${userUuid}' cannot approve or reject their own Purchase Request (APR-002, §55.18).`);
  }
}

export class PurchaseOrderNotFoundError extends DomainError {
  constructor(identifier: string) {
    super(`Purchase Order '${identifier}' was not found.`);
  }
}

export class PurchaseOrderAlreadyExistsError extends DomainError {
  constructor(public readonly companyUuid: string, public readonly orderNumber: string) {
    super(`Purchase Order '${orderNumber}' already exists for Company '${companyUuid}'.`);
  }
}

export class VendorNotActiveError extends DomainError {
  constructor(public readonly vendorUuid: string, public readonly status: string) {
    super(`Vendor '${vendorUuid}' in status '${status}' is not qualified/active for Purchase Orders (VEN-003).`);
  }
}

export class PurchaseRequestNotConvertibleError extends DomainError {
  constructor(public readonly purchaseRequestUuid: string, public readonly status: string) {
    super(`Purchase Request '${purchaseRequestUuid}' in status '${status}' cannot be converted to a Purchase Order (PRQ-001).`);
  }
}

export class InvalidPurchaseOrderLineError extends DomainError {
  constructor(message: string) {
    super(message);
  }
}

export class InvalidPurchaseOrderDeliveryDateError extends DomainError {
  constructor(public readonly orderDate: string, public readonly expectedDeliveryDate: string) {
    super(`Expected delivery date '${expectedDeliveryDate}' cannot precede order date '${orderDate}'.`);
  }
}

export class InvalidPurchaseOrderStatusTransitionError extends DomainError {
  constructor(public readonly fromStatus: string, public readonly toStatus: string) {
    super(`Cannot transition Purchase Order from '${fromStatus}' to '${toStatus}'.`);
  }
}

export class PurchaseOrderSelfApprovalError extends DomainError {
  constructor(public readonly userUuid: string) {
    super(`Purchase Request requester '${userUuid}' cannot confirm their own converted Purchase Order (APR-002, §56.18).`);
  }
}

export class GoodsReceiptNotFoundError extends DomainError {
  constructor(identifier: string) {
    super(`Goods Receipt '${identifier}' was not found.`);
  }
}

export class GoodsReceiptAlreadyExistsError extends DomainError {
  constructor(public readonly companyUuid: string, public readonly receiptNumber: string) {
    super(`Goods Receipt '${receiptNumber}' already exists for Company '${companyUuid}'.`);
  }
}

export class GoodsReceiptOrderNotEligibleError extends DomainError {
  constructor(public readonly purchaseOrderUuid: string, public readonly status: string) {
    super(`Purchase Order '${purchaseOrderUuid}' in status '${status}' is not eligible for Goods Receipt (GRC-004).`);
  }
}

export class GoodsReceiptQuantityExceedsRemainingError extends DomainError {
  constructor(public readonly purchaseOrderLineUuid: string, public readonly requested: string, public readonly remaining: string) {
    super(`Received quantity '${requested}' exceeds remaining unreceived quantity '${remaining}' for line '${purchaseOrderLineUuid}' (GRC-001).`);
  }
}

export class InvalidGoodsReceiptLineError extends DomainError {
  constructor(message: string) {
    super(message);
  }
}

export class InvalidGoodsReceiptStatusTransitionError extends DomainError {
  constructor(public readonly fromStatus: string, public readonly toStatus: string) {
    super(`Cannot transition Goods Receipt from '${fromStatus}' to '${toStatus}'.`);
  }
}

export class GoodsReceiptInspectionMismatchError extends DomainError {
  constructor(public readonly lineUuid: string, public readonly receivedQty: string, public readonly assessedQty: string) {
    super(`Line '${lineUuid}': accepted + rejected (${assessedQty}) must equal received quantity (${receivedQty}) (GRC-003).`);
  }
}

export class GoodsReceiptStockReceiptFailedError extends DomainError {
  constructor(public readonly productUuid: string, public readonly warehouseUuid: string, public readonly reason: string) {
    super(`Failed to receive Stock for Product '${productUuid}' into Warehouse '${warehouseUuid}': ${reason} (GRC-002).`);
  }
}

export class PurchaseInvoiceNotFoundError extends DomainError {
  constructor(identifier: string) {
    super(`Purchase Invoice '${identifier}' was not found.`);
  }
}

export class PurchaseInvoiceAlreadyExistsError extends DomainError {
  constructor(public readonly companyUuid: string, public readonly invoiceNumber: string) {
    super(`Purchase Invoice '${invoiceNumber}' already exists for Company '${companyUuid}'.`);
  }
}

export class PurchaseInvoiceOrderNotEligibleError extends DomainError {
  constructor(public readonly purchaseOrderUuid: string, public readonly status: string) {
    super(`Purchase Order '${purchaseOrderUuid}' in status '${status}' is not eligible for invoicing.`);
  }
}

export class InvalidPurchaseInvoiceLineError extends DomainError {
  constructor(message: string) {
    super(message);
  }
}

export class InvalidPurchaseInvoiceStatusTransitionError extends DomainError {
  constructor(public readonly fromStatus: string, public readonly toStatus: string) {
    super(`Cannot transition Purchase Invoice from '${fromStatus}' to '${toStatus}'.`);
  }
}

export class PurchaseInvoiceNotMatchedError extends DomainError {
  constructor(public readonly invoiceUuid: string, public readonly status: string) {
    super(`Purchase Invoice '${invoiceUuid}' in status '${status}' must pass three-way match before posting (PIV-001, PO-004).`);
  }
}

export class PurchaseInvoicePostingFailedError extends DomainError {
  constructor(public readonly reason: string) {
    super(`Failed to post Purchase Invoice Journal Entry: ${reason}`);
  }
}

export class DebitNoteNotFoundError extends DomainError {
  constructor(identifier: string) {
    super(`Debit Note '${identifier}' was not found.`);
  }
}

export class DebitNoteAlreadyExistsError extends DomainError {
  constructor(public readonly companyUuid: string, public readonly debitNoteNumber: string) {
    super(`Debit Note '${debitNoteNumber}' already exists for Company '${companyUuid}'.`);
  }
}

export class DebitNoteInvoiceNotEligibleError extends DomainError {
  constructor(public readonly purchaseInvoiceUuid: string, public readonly status: string) {
    super(`Purchase Invoice '${purchaseInvoiceUuid}' in status '${status}' is not eligible for a Debit Note (DBN-001).`);
  }
}

export class DebitNoteExceedsInvoiceBalanceError extends DomainError {
  constructor(public readonly debitNoteTotal: string, public readonly remainingBalance: string) {
    super(`Debit Note total '${debitNoteTotal}' exceeds Purchase Invoice remaining balance '${remainingBalance}' (DBN-001).`);
  }
}

export class DebitNoteQuantityExceedsInvoiceLineError extends DomainError {
  constructor(public readonly purchaseInvoiceLineUuid: string, public readonly requested: string, public readonly invoiced: string) {
    super(`Debit Note quantity '${requested}' exceeds invoiced quantity '${invoiced}' for line '${purchaseInvoiceLineUuid}' (DBN-003).`);
  }
}

export class InvalidDebitNoteLineError extends DomainError {
  constructor(message: string) {
    super(message);
  }
}

export class InvalidDebitNoteStatusTransitionError extends DomainError {
  constructor(public readonly fromStatus: string, public readonly toStatus: string) {
    super(`Cannot transition Debit Note from '${fromStatus}' to '${toStatus}'.`);
  }
}

export class DebitNotePostingFailedError extends DomainError {
  constructor(public readonly reason: string) {
    super(`Failed to post Debit Note Journal Entry: ${reason} (DBN-002).`);
  }
}

export class PurchaseReturnNotFoundError extends DomainError {
  constructor(identifier: string) {
    super(`Purchase Return '${identifier}' was not found.`);
  }
}

export class PurchaseReturnAlreadyExistsError extends DomainError {
  constructor(public readonly companyUuid: string, public readonly returnNumber: string) {
    super(`Purchase Return '${returnNumber}' already exists for Company '${companyUuid}'.`);
  }
}

export class PurchaseReturnReceiptNotEligibleError extends DomainError {
  constructor(public readonly goodsReceiptUuid: string, public readonly status: string) {
    super(`Goods Receipt '${goodsReceiptUuid}' in status '${status}' is not eligible for a Purchase Return (PRT-001).`);
  }
}

export class PurchaseReturnQuantityExceedsRemainingError extends DomainError {
  constructor(public readonly goodsReceiptLineUuid: string, public readonly requested: string, public readonly remaining: string) {
    super(`Returned quantity '${requested}' exceeds remaining returnable quantity '${remaining}' for line '${goodsReceiptLineUuid}' (PRT-001).`);
  }
}

export class InvalidPurchaseReturnLineError extends DomainError {
  constructor(message: string) {
    super(message);
  }
}

export class InvalidPurchaseReturnStatusTransitionError extends DomainError {
  constructor(public readonly fromStatus: string, public readonly toStatus: string) {
    super(`Cannot transition Purchase Return from '${fromStatus}' to '${toStatus}'.`);
  }
}

export class PurchaseReturnStockIssueFailedError extends DomainError {
  constructor(public readonly productUuid: string, public readonly warehouseUuid: string, public readonly reason: string) {
    super(`Failed to issue Stock for Product '${productUuid}' from Warehouse '${warehouseUuid}': ${reason} (PRT-002).`);
  }
}

export class PurchaseReturnInvoiceRequiredError extends DomainError {
  constructor(public readonly returnNumber: string) {
    super(`Purchase Return '${returnNumber}' must reference an eligible Posted or Partially Paid Purchase Invoice to generate a Debit Note (PRT-003).`);
  }
}
