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
  // Per 07_REST_API_STANDARDS.md §9.4's default for module-specific business
  // errors not individually listed.
  return { status: 422, code: "SLS_DOMAIN_ERROR" };
}
