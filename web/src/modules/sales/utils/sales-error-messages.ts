import type { ApiError } from "@/services/api-client";

// ERR-002/003: known Sales error codes (mirroring the backend's own
// domain-error-http-mapping.ts) map to specific, actionable copy; anything
// unmapped falls back to a safe generic message — never the raw server
// exception text, mirroring Inventory's own inventory-error-messages.ts.
const SALES_ERROR_MESSAGES: Record<string, string> = {
  AUTHZ_PERMISSION_DENIED: "You do not have permission to perform this action.",
  SLS_CUSTOMER_NOT_FOUND: "This Customer could not be found. It may have been removed.",
  SLS_CUSTOMER_ALREADY_EXISTS: "A Customer with this name already exists in this Company.",
  SLS_PRICE_LIST_NOT_FOUND: "This Price List could not be found.",
  SLS_PRICE_LIST_LINE_NOT_FOUND: "This Price List Line could not be found.",
  SLS_PRICE_LIST_ALREADY_EXISTS: "A Price List with this name already exists in this Company.",
  SLS_PRICE_LIST_CURRENCY_LOCKED: "Currency cannot be changed once the Price List has lines.",
  SLS_CUSTOMER_PRICE_LIST_COMPANY_MISMATCH: "Selected Price List belongs to a different Company than this Customer.",
  SLS_COMPANY_NOT_FOUND: "The selected Company could not be found.",
  SLS_PRODUCT_NOT_FOUND: "The selected Product could not be found.",
  SLS_PRODUCT_COMPANY_MISMATCH: "The selected Product belongs to a different Company than this Price List.",
  SLS_PRODUCT_WITHOUT_BASE_UNIT: "This Product has no base Unit and cannot be added to a Price List.",
  SLS_INVALID_COMPANY_TIME_ZONE: "The Company's configured time zone is invalid.",
  SLS_INVALID_PRICE_LIST_IDENTITY: "Price List name and Currency are required.",
  SLS_INVALID_PRICE_LIST_LINE_PRICE: "Price must be a non-negative amount.",
  SLS_INVALID_PRICE_LIST_LINE_MINIMUM_QUANTITY: "Minimum quantity must be at least 1.",
  SLS_INVALID_PRICE_LIST_LINE_DATE_RANGE: "The effective end date must not be before the start date.",
  SLS_PRICE_LIST_LINE_BACKDATED: "Dates cannot be earlier than the Company's current date.",
  SLS_PRICE_LIST_LINE_OVERLAP: "This line overlaps an existing line for the same Product and minimum quantity.",
  SLS_PRICE_LIST_LINE_IMMUTABLE: "Effective lines can only have their end date changed or price replaced.",
  SLS_PRICE_LIST_LINE_ENDED: "Ended lines cannot be changed or reopened.",
  SLS_PRICE_LIST_LINE_NOT_EFFECTIVE: "Only currently effective lines can be replaced. Edit future-dated lines directly.",
  SLS_INVALID_PRICE_RESOLUTION_QUANTITY: "Quantity must be a non-negative amount.",
  SLS_DOMAIN_ERROR: "Please check the highlighted fields and try again.",
  VALIDATION_ERROR: "Please check the highlighted fields and try again.",
  NETWORK_ERROR: "Unable to reach the server. Check your connection and try again.",
};

export function getSalesErrorMessage(error: ApiError | null | undefined): string | undefined {
  if (!error) {
    return undefined;
  }
  return SALES_ERROR_MESSAGES[error.code] ?? "Something went wrong. Please try again.";
}
