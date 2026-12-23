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
  return { status: 422, code: "PRC_DOMAIN_ERROR" };
}
