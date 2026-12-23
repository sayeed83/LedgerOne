// Maps this module's Domain errors to the HTTP status/code pair
// (07_REST_API_STANDARDS.md §5.3/§9.4). The handbook's documented mechanism
// for this is a single centralized error-handling middleware
// (05_CODING_STANDARDS.md Ch.18.5/Ch.31.5) — out of scope for this task.
// Kept here as a plain function, called from each controller's own catch
// block, so the mapping table still lives in exactly one place rather than
// being duplicated per controller; this is an interim measure until the
// real centralized middleware exists, mirroring Inventory's own
// domain-error-http-mapping.ts exactly.
import {
  DomainError,
  CustomerNotFoundError,
  CustomerAlreadyExistsError,
  PriceListNotFoundError,
  PriceListLineNotFoundError,
  CompanyNotFoundError,
  InvalidCompanyTimeZoneError,
  InvalidPriceListIdentityError,
  PriceListAlreadyExistsError,
  PriceListCurrencyLockedError,
  CustomerPriceListCompanyMismatchError,
  ProductNotFoundError,
  ProductCompanyMismatchError,
  ProductWithoutBaseUnitError,
  InvalidPriceListLinePriceError,
  InvalidPriceListLineMinimumQuantityError,
  InvalidPriceListLineDateRangeError,
  PriceListLineBackdatedError,
  PriceListLineOverlapError,
  PriceListLineImmutableError,
  PriceListLineEndedError,
  PriceListLineNotEffectiveError,
  InvalidPriceResolutionQuantityError,
  PermissionDeniedError,
  QuotationNotFoundError,
  QuotationAlreadyExistsError,
  InvalidQuotationValidityPeriodError,
  InvalidQuotationLineError,
  QuotationCustomerCompanyMismatchError,
  QuotationPriceListCompanyMismatchError,
  QuotationPriceNotFoundError,
  InvalidQuotationStatusTransitionError,
  QuotationExpiredError,
  QuotationNotExpiredError,
  SalesOrderNotFoundError,
  SalesOrderAlreadyExistsError,
  InvalidSalesOrderDeliveryDateError,
  InvalidSalesOrderLineError,
  SalesOrderCustomerCompanyMismatchError,
  InvalidSalesOrderStatusTransitionError,
  CreditLimitExceededError,
  StockReservationFailedError,
  QuotationNotConvertibleError,
  DeliveryNotFoundError,
  DeliveryAlreadyExistsError,
  DeliveryOrderNotEligibleError,
  DeliveryQuantityExceedsRemainingError,
  InvalidDeliveryLineError,
  InvalidDeliveryStatusTransitionError,
  DeliveryStockIssueFailedError,
  InvoiceNotFoundError,
  InvoiceAlreadyExistsError,
  InvoiceOrderNotEligibleError,
  InvoiceQuantityExceedsRemainingError,
  InvalidInvoiceLineError,
  InvalidInvoiceStatusTransitionError,
  InvoicePostingFailedError,
  CreditNoteNotFoundError,
  CreditNoteAlreadyExistsError,
  CreditNoteInvoiceNotEligibleError,
  CreditNoteExceedsInvoiceBalanceError,
  CreditNoteQuantityExceedsInvoiceLineError,
  InvalidCreditNoteLineError,
  InvalidCreditNoteStatusTransitionError,
  CreditNotePostingFailedError,
  SalesReturnNotFoundError,
  SalesReturnAlreadyExistsError,
  SalesReturnInvoiceNotEligibleError,
  SalesReturnQuantityExceedsRemainingError,
  InvalidSalesReturnLineError,
  InvalidSalesReturnStatusTransitionError,
  SalesReturnInspectionMismatchError,
  SalesReturnRestockFailedError,
  CollectionNotFoundError,
  CollectionAlreadyExistsError,
  CollectionAllocationExceedsInvoiceBalanceError,
  CollectionAllocationExceedsAvailableError,
  CollectionInvoiceMismatchError,
  InvalidCollectionAmountError,
  CollectionPostingFailedError,
} from "../../business/sales-errors";

export interface HttpErrorMapping {
  status: number;
  code: string;
}

export function mapDomainErrorToHttp(error: DomainError): HttpErrorMapping {
  if (error instanceof PermissionDeniedError) {
    return { status: 403, code: "AUTHZ_PERMISSION_DENIED" };
  }
  if (error instanceof CustomerNotFoundError) {
    return { status: 404, code: "SLS_CUSTOMER_NOT_FOUND" };
  }
  if (error instanceof CustomerAlreadyExistsError) {
    return { status: 409, code: "SLS_CUSTOMER_ALREADY_EXISTS" };
  }
  if (error instanceof PriceListNotFoundError) {
    return { status: 404, code: "SLS_PRICE_LIST_NOT_FOUND" };
  }
  if (error instanceof PriceListLineNotFoundError) {
    return { status: 404, code: "SLS_PRICE_LIST_LINE_NOT_FOUND" };
  }
  if (error instanceof CompanyNotFoundError) {
    return { status: 404, code: "SLS_COMPANY_NOT_FOUND" };
  }
  if (error instanceof ProductNotFoundError) {
    return { status: 404, code: "SLS_PRODUCT_NOT_FOUND" };
  }
  if (error instanceof PriceListAlreadyExistsError) {
    return { status: 409, code: "SLS_PRICE_LIST_ALREADY_EXISTS" };
  }
  if (error instanceof PriceListCurrencyLockedError) {
    return { status: 409, code: "SLS_PRICE_LIST_CURRENCY_LOCKED" };
  }
  if (error instanceof PriceListLineOverlapError) {
    return { status: 409, code: "SLS_PRICE_LIST_LINE_OVERLAP" };
  }
  if (error instanceof PriceListLineImmutableError) {
    return { status: 409, code: "SLS_PRICE_LIST_LINE_IMMUTABLE" };
  }
  if (error instanceof PriceListLineEndedError) {
    return { status: 409, code: "SLS_PRICE_LIST_LINE_ENDED" };
  }
  if (error instanceof PriceListLineNotEffectiveError) {
    return { status: 409, code: "SLS_PRICE_LIST_LINE_NOT_EFFECTIVE" };
  }
  if (error instanceof CustomerPriceListCompanyMismatchError) {
    return { status: 422, code: "SLS_CUSTOMER_PRICE_LIST_COMPANY_MISMATCH" };
  }
  if (error instanceof ProductCompanyMismatchError) {
    return { status: 422, code: "SLS_PRODUCT_COMPANY_MISMATCH" };
  }
  if (error instanceof ProductWithoutBaseUnitError) {
    return { status: 422, code: "SLS_PRODUCT_WITHOUT_BASE_UNIT" };
  }
  if (error instanceof InvalidCompanyTimeZoneError) {
    return { status: 422, code: "SLS_INVALID_COMPANY_TIME_ZONE" };
  }
  if (error instanceof InvalidPriceListIdentityError) {
    return { status: 422, code: "SLS_INVALID_PRICE_LIST_IDENTITY" };
  }
  if (error instanceof InvalidPriceListLinePriceError) {
    return { status: 422, code: "SLS_INVALID_PRICE_LIST_LINE_PRICE" };
  }
  if (error instanceof InvalidPriceListLineMinimumQuantityError) {
    return { status: 422, code: "SLS_INVALID_PRICE_LIST_LINE_MINIMUM_QUANTITY" };
  }
  if (error instanceof InvalidPriceListLineDateRangeError) {
    return { status: 422, code: "SLS_INVALID_PRICE_LIST_LINE_DATE_RANGE" };
  }
  if (error instanceof PriceListLineBackdatedError) {
    return { status: 422, code: "SLS_PRICE_LIST_LINE_BACKDATED" };
  }
  if (error instanceof InvalidPriceResolutionQuantityError) {
    return { status: 422, code: "SLS_INVALID_PRICE_RESOLUTION_QUANTITY" };
  }
  if (error instanceof QuotationNotFoundError) {
    return { status: 404, code: "SLS_QUOTATION_NOT_FOUND" };
  }
  if (error instanceof QuotationAlreadyExistsError) {
    return { status: 409, code: "SLS_QUOTATION_ALREADY_EXISTS" };
  }
  if (error instanceof InvalidQuotationStatusTransitionError) {
    return { status: 409, code: "SLS_INVALID_QUOTATION_STATUS_TRANSITION" };
  }
  if (error instanceof QuotationExpiredError) {
    return { status: 409, code: "SLS_QUOTATION_EXPIRED" };
  }
  if (error instanceof QuotationNotExpiredError) {
    return { status: 409, code: "SLS_QUOTATION_NOT_EXPIRED" };
  }
  if (error instanceof InvalidQuotationValidityPeriodError) {
    return { status: 422, code: "SLS_INVALID_QUOTATION_VALIDITY_PERIOD" };
  }
  if (error instanceof InvalidQuotationLineError) {
    return { status: 422, code: "SLS_INVALID_QUOTATION_LINE" };
  }
  if (error instanceof QuotationCustomerCompanyMismatchError) {
    return { status: 422, code: "SLS_QUOTATION_CUSTOMER_COMPANY_MISMATCH" };
  }
  if (error instanceof QuotationPriceListCompanyMismatchError) {
    return { status: 422, code: "SLS_QUOTATION_PRICE_LIST_COMPANY_MISMATCH" };
  }
  if (error instanceof QuotationPriceNotFoundError) {
    return { status: 422, code: "SLS_QUOTATION_PRICE_NOT_FOUND" };
  }
  if (error instanceof SalesOrderNotFoundError) {
    return { status: 404, code: "SLS_SALES_ORDER_NOT_FOUND" };
  }
  if (error instanceof SalesOrderAlreadyExistsError) {
    return { status: 409, code: "SLS_SALES_ORDER_ALREADY_EXISTS" };
  }
  if (error instanceof InvalidSalesOrderStatusTransitionError) {
    return { status: 409, code: "SLS_INVALID_SALES_ORDER_STATUS_TRANSITION" };
  }
  if (error instanceof QuotationNotConvertibleError) {
    return { status: 409, code: "SLS_QUOTATION_NOT_CONVERTIBLE" };
  }
  if (error instanceof StockReservationFailedError) {
    return { status: 409, code: "SLS_STOCK_RESERVATION_FAILED" };
  }
  if (error instanceof CreditLimitExceededError) {
    return { status: 422, code: "SLS_CREDIT_LIMIT_EXCEEDED" };
  }
  if (error instanceof InvalidSalesOrderDeliveryDateError) {
    return { status: 422, code: "SLS_INVALID_SALES_ORDER_DELIVERY_DATE" };
  }
  if (error instanceof InvalidSalesOrderLineError) {
    return { status: 422, code: "SLS_INVALID_SALES_ORDER_LINE" };
  }
  if (error instanceof SalesOrderCustomerCompanyMismatchError) {
    return { status: 422, code: "SLS_SALES_ORDER_CUSTOMER_COMPANY_MISMATCH" };
  }
  if (error instanceof DeliveryNotFoundError) {
    return { status: 404, code: "SLS_DELIVERY_NOT_FOUND" };
  }
  if (error instanceof DeliveryAlreadyExistsError) {
    return { status: 409, code: "SLS_DELIVERY_ALREADY_EXISTS" };
  }
  if (error instanceof DeliveryOrderNotEligibleError) {
    return { status: 409, code: "SLS_DELIVERY_ORDER_NOT_ELIGIBLE" };
  }
  if (error instanceof InvalidDeliveryStatusTransitionError) {
    return { status: 409, code: "SLS_INVALID_DELIVERY_STATUS_TRANSITION" };
  }
  if (error instanceof DeliveryStockIssueFailedError) {
    return { status: 409, code: "SLS_DELIVERY_STOCK_ISSUE_FAILED" };
  }
  if (error instanceof DeliveryQuantityExceedsRemainingError) {
    return { status: 422, code: "SLS_DELIVERY_QUANTITY_EXCEEDS_REMAINING" };
  }
  if (error instanceof InvalidDeliveryLineError) {
    return { status: 422, code: "SLS_INVALID_DELIVERY_LINE" };
  }
  if (error instanceof InvoiceNotFoundError) {
    return { status: 404, code: "SLS_INVOICE_NOT_FOUND" };
  }
  if (error instanceof InvoiceAlreadyExistsError) {
    return { status: 409, code: "SLS_INVOICE_ALREADY_EXISTS" };
  }
  if (error instanceof InvoiceOrderNotEligibleError) {
    return { status: 409, code: "SLS_INVOICE_ORDER_NOT_ELIGIBLE" };
  }
  if (error instanceof InvalidInvoiceStatusTransitionError) {
    return { status: 409, code: "SLS_INVALID_INVOICE_STATUS_TRANSITION" };
  }
  if (error instanceof InvoicePostingFailedError) {
    return { status: 422, code: "SLS_INVOICE_POSTING_FAILED" };
  }
  if (error instanceof InvoiceQuantityExceedsRemainingError) {
    return { status: 422, code: "SLS_INVOICE_QUANTITY_EXCEEDS_REMAINING" };
  }
  if (error instanceof InvalidInvoiceLineError) {
    return { status: 422, code: "SLS_INVALID_INVOICE_LINE" };
  }
  if (error instanceof CreditNoteNotFoundError) {
    return { status: 404, code: "SLS_CREDIT_NOTE_NOT_FOUND" };
  }
  if (error instanceof CreditNoteAlreadyExistsError) {
    return { status: 409, code: "SLS_CREDIT_NOTE_ALREADY_EXISTS" };
  }
  if (error instanceof CreditNoteInvoiceNotEligibleError) {
    return { status: 409, code: "SLS_CREDIT_NOTE_INVOICE_NOT_ELIGIBLE" };
  }
  if (error instanceof InvalidCreditNoteStatusTransitionError) {
    return { status: 409, code: "SLS_INVALID_CREDIT_NOTE_STATUS_TRANSITION" };
  }
  if (error instanceof CreditNotePostingFailedError) {
    return { status: 422, code: "SLS_CREDIT_NOTE_POSTING_FAILED" };
  }
  if (error instanceof CreditNoteExceedsInvoiceBalanceError) {
    return { status: 422, code: "SLS_CREDIT_NOTE_EXCEEDS_INVOICE_BALANCE" };
  }
  if (error instanceof CreditNoteQuantityExceedsInvoiceLineError) {
    return { status: 422, code: "SLS_CREDIT_NOTE_QUANTITY_EXCEEDS_INVOICE_LINE" };
  }
  if (error instanceof InvalidCreditNoteLineError) {
    return { status: 422, code: "SLS_INVALID_CREDIT_NOTE_LINE" };
  }
  if (error instanceof SalesReturnNotFoundError) {
    return { status: 404, code: "SLS_SALES_RETURN_NOT_FOUND" };
  }
  if (error instanceof SalesReturnAlreadyExistsError) {
    return { status: 409, code: "SLS_SALES_RETURN_ALREADY_EXISTS" };
  }
  if (error instanceof SalesReturnInvoiceNotEligibleError) {
    return { status: 409, code: "SLS_SALES_RETURN_INVOICE_NOT_ELIGIBLE" };
  }
  if (error instanceof InvalidSalesReturnStatusTransitionError) {
    return { status: 409, code: "SLS_INVALID_SALES_RETURN_STATUS_TRANSITION" };
  }
  if (error instanceof SalesReturnRestockFailedError) {
    return { status: 409, code: "SLS_SALES_RETURN_RESTOCK_FAILED" };
  }
  if (error instanceof SalesReturnQuantityExceedsRemainingError) {
    return { status: 422, code: "SLS_SALES_RETURN_QUANTITY_EXCEEDS_REMAINING" };
  }
  if (error instanceof SalesReturnInspectionMismatchError) {
    return { status: 422, code: "SLS_SALES_RETURN_INSPECTION_MISMATCH" };
  }
  if (error instanceof InvalidSalesReturnLineError) {
    return { status: 422, code: "SLS_INVALID_SALES_RETURN_LINE" };
  }
  if (error instanceof CollectionNotFoundError) {
    return { status: 404, code: "SLS_COLLECTION_NOT_FOUND" };
  }
  if (error instanceof CollectionAlreadyExistsError) {
    return { status: 409, code: "SLS_COLLECTION_ALREADY_EXISTS" };
  }
  if (error instanceof CollectionAllocationExceedsInvoiceBalanceError) {
    return { status: 422, code: "SLS_COLLECTION_ALLOCATION_EXCEEDS_INVOICE_BALANCE" };
  }
  if (error instanceof CollectionAllocationExceedsAvailableError) {
    return { status: 422, code: "SLS_COLLECTION_ALLOCATION_EXCEEDS_AVAILABLE" };
  }
  if (error instanceof CollectionInvoiceMismatchError) {
    return { status: 422, code: "SLS_COLLECTION_INVOICE_MISMATCH" };
  }
  if (error instanceof InvalidCollectionAmountError) {
    return { status: 422, code: "SLS_INVALID_COLLECTION_AMOUNT" };
  }
  if (error instanceof CollectionPostingFailedError) {
    return { status: 422, code: "SLS_COLLECTION_POSTING_FAILED" };
  }
  // Per 07_REST_API_STANDARDS.md §9.4's default for module-specific business
  // errors not individually listed.
  return { status: 422, code: "SLS_DOMAIN_ERROR" };
}
