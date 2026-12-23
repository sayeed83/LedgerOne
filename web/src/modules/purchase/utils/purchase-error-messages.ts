import type { ApiError } from "@/services/api-client";

const PURCHASE_ERROR_MESSAGES: Record<string, string> = {
  AUTHZ_PERMISSION_DENIED: "You do not have permission to perform this action.",
  PRC_VENDOR_NOT_FOUND: "This Vendor could not be found.",
  PRC_VENDOR_ALREADY_EXISTS: "A Vendor with this name already exists in this Company.",
  PRC_INVALID_VENDOR_STATUS_TRANSITION: "This status transition is not allowed in the Vendor's current status.",
  PRC_INVALID_VENDOR_BANKING: "Please provide all required banking details.",
  PRC_PURCHASE_REQUEST_NOT_FOUND: "This Purchase Request could not be found.",
  PRC_PURCHASE_REQUEST_ALREADY_EXISTS: "A Purchase Request with this number already exists in this Company.",
  PRC_INVALID_PURCHASE_REQUEST_STATUS_TRANSITION: "This action is not allowed in the Purchase Request's current status.",
  PRC_PURCHASE_REQUEST_SELF_APPROVAL: "You cannot approve or reject your own Purchase Request (APR-002, §55.18).",
  PRC_INVALID_PURCHASE_REQUEST_LINE: "Each line must specify a Product or description and a quantity greater than zero.",
  PRC_PURCHASE_ORDER_NOT_FOUND: "This Purchase Order could not be found.",
  PRC_PURCHASE_ORDER_ALREADY_EXISTS: "A Purchase Order with this number already exists in this Company.",
  PRC_INVALID_PURCHASE_ORDER_STATUS_TRANSITION: "This action is not allowed in the Purchase Order's current status.",
  PRC_PURCHASE_REQUEST_NOT_CONVERTIBLE: "Only Approved Purchase Requests can be converted to Purchase Orders (PRQ-001).",
  PRC_VENDOR_NOT_ACTIVE: "Selected Vendor must be qualified/Active before placing Purchase Orders (VEN-003).",
  PRC_PURCHASE_ORDER_SELF_APPROVAL: "The Purchase Request requester cannot confirm their own converted Purchase Order (APR-002).",
  PRC_INVALID_PURCHASE_ORDER_LINE: "Check the Purchase Order line items and try again.",
  PRC_INVALID_PURCHASE_ORDER_DELIVERY_DATE: "Expected delivery date cannot precede the order date.",
  PRC_DOMAIN_ERROR: "Please check the highlighted fields and try again.",
  VALIDATION_ERROR: "Please check the highlighted fields and try again.",
  NETWORK_ERROR: "Unable to reach the server. Check your connection and try again.",
};

export function getPurchaseErrorMessage(error: ApiError | null | undefined): string | undefined {
  if (!error) return undefined;
  return PURCHASE_ERROR_MESSAGES[error.code] ?? "Something went wrong. Please try again.";
}
