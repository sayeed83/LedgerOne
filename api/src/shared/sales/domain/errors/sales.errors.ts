// Typed error hierarchy (05_CODING_STANDARDS.md Ch.18.3) — every business
// condition this module's use cases can fail with gets a named subclass of
// DomainError; presentation-layer code (not built yet) maps these to HTTP
// status codes. Never a bare `throw new Error(...)` for a known condition.
export abstract class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = this.constructor.name;
  }
}

/** Raised when a tenant-scoped lookup by `uuid` matches no row — either the Customer does not exist or it does not belong to the resolved tenant (06_DATABASE_STANDARDS.md MT-002). Thrown by `updateCustomer` on zero rows matched (`updateMany`+refetch pattern), and by the Business layer when a supplied Customer cannot be resolved. */
export class CustomerNotFoundError extends DomainError {
  constructor(identifier: string) {
    super(`Customer '${identifier}' was not found.`);
  }
}

/** Raised by `createCustomer`/`updateCustomer` when another (non-deleted) Customer in the same Company already uses the same `name` (00_BUSINESS_RULES.md Ch.45.7 CUS-001 — every Customer belongs to exactly one Company; enforced here as name-uniqueness within that Company, mirroring Product's own PRD-001 code-uniqueness treatment). */
export class CustomerAlreadyExistsError extends DomainError {
  constructor(public readonly companyUuid: string, public readonly customerName: string) {
    super(`Customer '${customerName}' already exists for Company '${companyUuid}'.`);
  }
}

/** Raised when a tenant-scoped lookup by `uuid` matches no Price List row (00_BUSINESS_RULES.md Ch.46, 06_DATABASE_STANDARDS.md MT-002). Thrown by `updatePriceList` on zero rows matched (`updateMany`+refetch pattern), mirroring `CustomerNotFoundError`. */
export class PriceListNotFoundError extends DomainError {
  constructor(identifier: string) {
    super(`Price List '${identifier}' was not found.`);
  }
}

/** Raised when a tenant-scoped lookup by `uuid` matches no Price List Line row (00_BUSINESS_RULES.md Ch.46.3, MT-002). Thrown by `updatePriceListLine`/`removePriceListLine` on zero rows matched, mirroring Journal Entry's own `JournalEntryLineNotFoundError`. */
export class PriceListLineNotFoundError extends DomainError {
  constructor(identifier: string) {
    super(`Price List Line '${identifier}' was not found.`);
  }
}

/** Raised when Organization's published Company Time Zone contract returns `null` — the Company does not exist, is soft-deleted, or belongs to another tenant (ADR-005 §7: the consumer maps the contract's `null` to its own error; Organization's error classes never cross the module boundary). */
export class CompanyNotFoundError extends DomainError {
  constructor(public readonly companyUuid: string) {
    super(`Company '${companyUuid}' was not found.`);
  }
}

/** Raised when a Company's stored Time Zone is not a recognized IANA identifier (00_BUSINESS_RULES.md Ch.8.8) — fails loudly rather than falling back to UTC or the server zone (ADR-005 §6, 05_CODING_STANDARDS.md Ch.2.9). */
export class InvalidCompanyTimeZoneError extends DomainError {
  constructor(public readonly companyUuid: string, public readonly timeZone: string) {
    super(`Company '${companyUuid}' has an unrecognized time zone '${timeZone}'.`);
  }
}

/** Raised when a Price List's required name or Currency (00_BUSINESS_RULES.md Ch.46.8) is blank. */
export class InvalidPriceListIdentityError extends DomainError {
  constructor(public readonly field: "name" | "currencyUuid") {
    super(`Price List ${field} is required.`);
  }
}

/** Raised when another non-deleted Price List in the same Company already uses the name (00_BUSINESS_RULES.md Ch.46.8 — enforced explicitly here because the `(company_uuid, name, deleted_at)` unique index does not stop duplicate live rows in MySQL), mirroring `CustomerAlreadyExistsError`. */
export class PriceListAlreadyExistsError extends DomainError {
  constructor(public readonly companyUuid: string, public readonly priceListName: string) {
    super(`Price List '${priceListName}' already exists for Company '${companyUuid}'.`);
  }
}

/** Raised when changing a Price List's Currency after it has at least one line (00_BUSINESS_RULES.md Ch.46.7 PRC-006). */
export class PriceListCurrencyLockedError extends DomainError {
  constructor(public readonly priceListUuid: string) {
    super(`Price List '${priceListUuid}' already has lines; its Currency cannot be changed.`);
  }
}

/** Raised when assigning a Customer a Price List of another Company (00_BUSINESS_RULES.md Ch.46.7 PRC-004/PRC-005). */
export class CustomerPriceListCompanyMismatchError extends DomainError {
  constructor(public readonly customerUuid: string, public readonly priceListUuid: string) {
    super(`Price List '${priceListUuid}' does not belong to Customer '${customerUuid}''s Company.`);
  }
}

/** Raised when Inventory's published Product pricing contract returns `null` — the Product does not exist, is soft-deleted, or belongs to another tenant (ADR-005 §7). */
export class ProductNotFoundError extends DomainError {
  constructor(public readonly productUuid: string) {
    super(`Product '${productUuid}' was not found.`);
  }
}

/** Raised when a Price List Line's Product belongs to a Company other than the Price List's (00_BUSINESS_RULES.md Ch.46.7 PRC-004). */
export class ProductCompanyMismatchError extends DomainError {
  constructor(public readonly productUuid: string, public readonly priceListUuid: string) {
    super(`Product '${productUuid}' does not belong to Price List '${priceListUuid}''s Company.`);
  }
}

/** Raised when a Price List Line's Product has no base Unit (00_BUSINESS_RULES.md Ch.46.7 PRC-003). */
export class ProductWithoutBaseUnitError extends DomainError {
  constructor(public readonly productUuid: string) {
    super(`Product '${productUuid}' has no base Unit and cannot be priced on a Price List.`);
  }
}

/** Raised when a line's price is not a non-negative amount (00_BUSINESS_RULES.md Ch.46.8). */
export class InvalidPriceListLinePriceError extends DomainError {
  constructor(public readonly price: string) {
    super(`Price List Line price '${price}' must be a non-negative amount.`);
  }
}

/** Raised when a line's minimum quantity is not a quantity of at least 1 (00_BUSINESS_RULES.md Ch.46.8, PRC-003). */
export class InvalidPriceListLineMinimumQuantityError extends DomainError {
  constructor(public readonly minimumQuantity: string) {
    super(`Price List Line minimum quantity '${minimumQuantity}' must be at least 1.`);
  }
}

/** Raised when a line's end date is before its start date (00_BUSINESS_RULES.md Ch.46.8), or a replacement does not start within the line it replaces (§46.5). */
export class InvalidPriceListLineDateRangeError extends DomainError {
  constructor(public readonly effectiveStartDate: string, public readonly effectiveEndDate: string) {
    super(`Price List Line effective dates '${effectiveStartDate}'–'${effectiveEndDate}' are not a valid range.`);
  }
}

/** Raised when a line would start, or an effective line would end, earlier than the Company's current date (00_BUSINESS_RULES.md Ch.46.7 PRC-007 — no backdating). */
export class PriceListLineBackdatedError extends DomainError {
  constructor(public readonly date: string, public readonly companyCurrentDate: string) {
    super(`Date '${date}' is earlier than the Company's current date '${companyCurrentDate}'; Price List history cannot be backdated.`);
  }
}

/** Raised when a line would overlap another line of the same Price List, Product and minimum quantity (00_BUSINESS_RULES.md Ch.46.7 PRC-001). */
export class PriceListLineOverlapError extends DomainError {
  constructor(public readonly productUuid: string, public readonly minimumQuantity: string, public readonly conflictingLineUuid: string) {
    super(`Price List Line for Product '${productUuid}' at minimum quantity '${minimumQuantity}' overlaps line '${conflictingLineUuid}'.`);
  }
}

/** Raised when changing anything but the end date of an effective line, or deleting it (00_BUSINESS_RULES.md Ch.46.7 PRC-007). */
export class PriceListLineImmutableError extends DomainError {
  constructor(public readonly lineUuid: string) {
    super(`Price List Line '${lineUuid}' is effective; only its end date may change.`);
  }
}

/** Raised when changing an ended line in any way, including reopening it (00_BUSINESS_RULES.md Ch.46.7 PRC-007). */
export class PriceListLineEndedError extends DomainError {
  constructor(public readonly lineUuid: string) {
    super(`Price List Line '${lineUuid}' has ended and cannot be changed or reopened.`);
  }
}

/** Raised when replacing the price of a line that is not currently effective — a future-dated line is edited in place instead (00_BUSINESS_RULES.md Ch.46.5, PRC-007). */
export class PriceListLineNotEffectiveError extends DomainError {
  constructor(public readonly lineUuid: string) {
    super(`Price List Line '${lineUuid}' is not currently effective; edit a future-dated line directly.`);
  }
}

/** Raised when a price-resolution quantity is not a non-negative quantity (00_BUSINESS_RULES.md Ch.46.7 PRC-002). */
export class InvalidPriceResolutionQuantityError extends DomainError {
  constructor(public readonly quantity: string) {
    super(`Quantity '${quantity}' must be a non-negative quantity.`);
  }
}

/** Raised by a Price List use case when Authorization's published permission-check contract reports that the caller lacks the operation's permission key (09_SECURITY_GUIDELINES.md AUTHZ-003, ADR-008 §5) — the authoritative Business-layer check; maps to HTTP 403. Names only the caller and the key, never role information. */
export class PermissionDeniedError extends DomainError {
  constructor(public readonly userUuid: string, public readonly permissionKey: string) {
    super(`User '${userUuid}' does not have permission '${permissionKey}'.`);
  }
}

/** Raised when a tenant-scoped Quotation lookup matches no row (06_DATABASE_STANDARDS.md MT-002). */
export class QuotationNotFoundError extends DomainError {
  constructor(identifier: string) {
    super(`Quotation '${identifier}' was not found.`);
  }
}

/** Raised when creating a Quotation with a quotation number already used in the same Company (ADR-010 §1). */
export class QuotationAlreadyExistsError extends DomainError {
  constructor(public readonly companyUuid: string, public readonly quotationNumber: string) {
    super(`Quotation '${quotationNumber}' already exists for Company '${companyUuid}'.`);
  }
}

/** Raised when Quotation validity period end date is not after the Quotation date (Ch.47.8). */
export class InvalidQuotationValidityPeriodError extends DomainError {
  constructor(public readonly quotationDate: string, public readonly validUntil: string) {
    super(`Quotation validUntil '${validUntil}' must be after quotationDate '${quotationDate}'.`);
  }
}

/** Raised when a Quotation has no line items or invalid line values (ADR-010 §2). */
export class InvalidQuotationLineError extends DomainError {
  constructor(message: string) {
    super(message);
  }
}

/** Raised when a Quotation's Customer belongs to a different Company than the Quotation (ADR-010 §1). */
export class QuotationCustomerCompanyMismatchError extends DomainError {
  constructor(public readonly customerUuid: string, public readonly companyUuid: string) {
    super(`Customer '${customerUuid}' does not belong to Company '${companyUuid}'.`);
  }
}

/** Raised when a Quotation Line references a Price List of another Company (ADR-010 §3). */
export class QuotationPriceListCompanyMismatchError extends DomainError {
  constructor(public readonly priceListUuid: string, public readonly companyUuid: string) {
    super(`Price List '${priceListUuid}' does not belong to Company '${companyUuid}'.`);
  }
}

/** Raised when a non-manual Quotation Line references a Price List that has no applicable price (Ch.47.8, ADR-010 §3). */
export class QuotationPriceNotFoundError extends DomainError {
  constructor(public readonly productUuid: string, public readonly priceListUuid: string) {
    super(`No applicable price found for Product '${productUuid}' on Price List '${priceListUuid}'.`);
  }
}

/** Raised when attempting an invalid Quotation lifecycle transition (Ch.47.5). */
export class InvalidQuotationStatusTransitionError extends DomainError {
  constructor(public readonly fromStatus: string, public readonly toStatus: string) {
    super(`Cannot transition Quotation from '${fromStatus}' to '${toStatus}'.`);
  }
}

/** Raised when accepting/rejecting a Quotation past its validity date (Ch.47.7 QUO-001). */
export class QuotationExpiredError extends DomainError {
  constructor(public readonly quotationUuid: string, public readonly validUntil: string) {
    super(`Quotation '${quotationUuid}' expired after '${validUntil}'.`);
  }
}

/** Raised when expiring a Quotation whose validity date has not yet passed (Ch.47.7 QUO-001). */
export class QuotationNotExpiredError extends DomainError {
  constructor(public readonly quotationUuid: string, public readonly validUntil: string) {
    super(`Quotation '${quotationUuid}' is still valid until '${validUntil}'.`);
  }
}

/** Raised when a tenant-scoped Sales Order lookup matches no row (MT-002). */
export class SalesOrderNotFoundError extends DomainError {
  constructor(identifier: string) {
    super(`Sales Order '${identifier}' was not found.`);
  }
}

/** Raised when creating a Sales Order with an order number already used in the same Company (ADR-011 §2). */
export class SalesOrderAlreadyExistsError extends DomainError {
  constructor(public readonly companyUuid: string, public readonly orderNumber: string) {
    super(`Sales Order '${orderNumber}' already exists for Company '${companyUuid}'.`);
  }
}

/** Raised when requested delivery date precedes order date (Ch.48.8). */
export class InvalidSalesOrderDeliveryDateError extends DomainError {
  constructor(public readonly orderDate: string, public readonly requestedDeliveryDate: string) {
    super(`Requested delivery date '${requestedDeliveryDate}' cannot precede order date '${orderDate}'.`);
  }
}

/** Raised when Sales Order lines are empty or invalid (Ch.48.8). */
export class InvalidSalesOrderLineError extends DomainError {
  constructor(message: string) {
    super(message);
  }
}

/** Raised when a Sales Order's Customer belongs to a different Company. */
export class SalesOrderCustomerCompanyMismatchError extends DomainError {
  constructor(public readonly customerUuid: string, public readonly companyUuid: string) {
    super(`Customer '${customerUuid}' does not belong to Company '${companyUuid}'.`);
  }
}

/** Raised when attempting an invalid Sales Order lifecycle transition (Ch.48.5). */
export class InvalidSalesOrderStatusTransitionError extends DomainError {
  constructor(public readonly fromStatus: string, public readonly toStatus: string) {
    super(`Cannot transition Sales Order from '${fromStatus}' to '${toStatus}'.`);
  }
}

/** Raised when confirming a Sales Order exceeds the Customer's credit limit without override (SO-002, CUS-002). */
export class CreditLimitExceededError extends DomainError {
  constructor(public readonly orderTotal: string, public readonly creditLimit: string) {
    super(`Sales Order total '${orderTotal}' exceeds Customer credit limit '${creditLimit}'.`);
  }
}

/** Raised when confirming a Sales Order fails Stock reservation (SO-001). */
export class StockReservationFailedError extends DomainError {
  constructor(public readonly productUuid: string, public readonly warehouseUuid: string, public readonly reason: string) {
    super(`Failed to reserve Stock for Product '${productUuid}' in Warehouse '${warehouseUuid}': ${reason}.`);
  }
}

/** Raised when converting a Quotation that is not in ACCEPTED status or already converted (QUO-002). */
export class QuotationNotConvertibleError extends DomainError {
  constructor(public readonly quotationUuid: string, public readonly status: string) {
    super(`Quotation '${quotationUuid}' in status '${status}' cannot be converted to a Sales Order.`);
  }
}

export class DeliveryNotFoundError extends DomainError {
  constructor(identifier: string) {
    super(`Delivery '${identifier}' was not found.`);
  }
}

export class DeliveryAlreadyExistsError extends DomainError {
  constructor(public readonly companyUuid: string, public readonly deliveryNumber: string) {
    super(`Delivery '${deliveryNumber}' already exists for Company '${companyUuid}'.`);
  }
}

export class DeliveryOrderNotEligibleError extends DomainError {
  constructor(public readonly salesOrderUuid: string, public readonly status: string) {
    super(`Sales Order '${salesOrderUuid}' in status '${status}' is not eligible for Delivery (DLV-003).`);
  }
}

export class DeliveryQuantityExceedsRemainingError extends DomainError {
  constructor(public readonly salesOrderLineUuid: string, public readonly requested: string, public readonly remaining: string) {
    super(`Delivery quantity '${requested}' exceeds remaining undelivered quantity '${remaining}' for line '${salesOrderLineUuid}' (DLV-001).`);
  }
}

export class InvalidDeliveryLineError extends DomainError {
  constructor(message: string) {
    super(message);
  }
}

export class InvalidDeliveryStatusTransitionError extends DomainError {
  constructor(public readonly fromStatus: string, public readonly toStatus: string) {
    super(`Cannot transition Delivery from '${fromStatus}' to '${toStatus}'.`);
  }
}

export class DeliveryStockIssueFailedError extends DomainError {
  constructor(public readonly productUuid: string, public readonly warehouseUuid: string, public readonly reason: string) {
    super(`Failed to issue Stock for Product '${productUuid}' from Warehouse '${warehouseUuid}': ${reason}.`);
  }
}

export class InvoiceNotFoundError extends DomainError {
  constructor(identifier: string) {
    super(`Invoice '${identifier}' was not found.`);
  }
}

export class InvoiceAlreadyExistsError extends DomainError {
  constructor(public readonly companyUuid: string, public readonly invoiceNumber: string) {
    super(`Invoice '${invoiceNumber}' already exists for Company '${companyUuid}'.`);
  }
}

export class InvoiceOrderNotEligibleError extends DomainError {
  constructor(public readonly salesOrderUuid: string, public readonly status: string) {
    super(`Sales Order '${salesOrderUuid}' in status '${status}' is not eligible for invoicing (INV-001).`);
  }
}

export class InvoiceQuantityExceedsRemainingError extends DomainError {
  constructor(public readonly salesOrderLineUuid: string, public readonly requested: string, public readonly remaining: string) {
    super(`Invoice quantity '${requested}' exceeds remaining uninvoiced quantity '${remaining}' for line '${salesOrderLineUuid}' (INV-001).`);
  }
}

export class InvalidInvoiceLineError extends DomainError {
  constructor(message: string) {
    super(message);
  }
}

export class InvalidInvoiceStatusTransitionError extends DomainError {
  constructor(public readonly fromStatus: string, public readonly toStatus: string) {
    super(`Cannot transition Invoice from '${fromStatus}' to '${toStatus}'.`);
  }
}

export class InvoicePostingFailedError extends DomainError {
  constructor(public readonly reason: string) {
    super(`Failed to post Invoice Journal Entry: ${reason}`);
  }
}

export class CreditNoteNotFoundError extends DomainError {
  constructor(identifier: string) {
    super(`Credit Note '${identifier}' was not found.`);
  }
}

export class CreditNoteAlreadyExistsError extends DomainError {
  constructor(public readonly companyUuid: string, public readonly creditNoteNumber: string) {
    super(`Credit Note '${creditNoteNumber}' already exists for Company '${companyUuid}'.`);
  }
}

export class CreditNoteInvoiceNotEligibleError extends DomainError {
  constructor(public readonly invoiceUuid: string, public readonly status: string) {
    super(`Invoice '${invoiceUuid}' in status '${status}' is not eligible for a Credit Note (CRN-001).`);
  }
}

export class CreditNoteExceedsInvoiceBalanceError extends DomainError {
  constructor(public readonly requested: string, public readonly remainingBalance: string) {
    super(`Credit Note total '${requested}' exceeds Invoice remaining outstanding balance '${remainingBalance}' (CRN-001).`);
  }
}

export class CreditNoteQuantityExceedsInvoiceLineError extends DomainError {
  constructor(public readonly invoiceLineUuid: string, public readonly requested: string, public readonly invoiced: string) {
    super(`Credit Note quantity '${requested}' exceeds invoiced quantity '${invoiced}' for line '${invoiceLineUuid}' (CRN-003).`);
  }
}

export class InvalidCreditNoteLineError extends DomainError {
  constructor(message: string) {
    super(message);
  }
}

export class InvalidCreditNoteStatusTransitionError extends DomainError {
  constructor(public readonly fromStatus: string, public readonly toStatus: string) {
    super(`Cannot transition Credit Note from '${fromStatus}' to '${toStatus}'.`);
  }
}

export class CreditNotePostingFailedError extends DomainError {
  constructor(public readonly reason: string) {
    super(`Failed to post Credit Note reversing Journal Entry: ${reason}`);
  }
}

export class SalesReturnNotFoundError extends DomainError {
  constructor(identifier: string) {
    super(`Sales Return '${identifier}' was not found.`);
  }
}

export class SalesReturnAlreadyExistsError extends DomainError {
  constructor(public readonly companyUuid: string, public readonly returnNumber: string) {
    super(`Sales Return '${returnNumber}' already exists for Company '${companyUuid}'.`);
  }
}

export class SalesReturnInvoiceNotEligibleError extends DomainError {
  constructor(public readonly invoiceUuid: string, public readonly status: string) {
    super(`Invoice '${invoiceUuid}' in status '${status}' is not eligible for a Sales Return (SRT-001).`);
  }
}

export class SalesReturnQuantityExceedsRemainingError extends DomainError {
  constructor(public readonly invoiceLineUuid: string, public readonly requested: string, public readonly remaining: string) {
    super(`Returned quantity '${requested}' exceeds remaining returnable quantity '${remaining}' for line '${invoiceLineUuid}' (SRT-001).`);
  }
}

export class InvalidSalesReturnLineError extends DomainError {
  constructor(message: string) {
    super(message);
  }
}

export class InvalidSalesReturnStatusTransitionError extends DomainError {
  constructor(public readonly fromStatus: string, public readonly toStatus: string) {
    super(`Cannot transition Sales Return from '${fromStatus}' to '${toStatus}'.`);
  }
}

export class SalesReturnInspectionMismatchError extends DomainError {
  constructor(public readonly lineUuid: string, public readonly returnedQty: string, public readonly assessedQty: string) {
    super(`Line '${lineUuid}': resalable + damaged (${assessedQty}) must equal returned quantity (${returnedQty}) (§52.12).`);
  }
}

export class SalesReturnRestockFailedError extends DomainError {
  constructor(public readonly productUuid: string, public readonly warehouseUuid: string, public readonly reason: string) {
    super(`Failed to restock returned Product '${productUuid}' into Warehouse '${warehouseUuid}': ${reason} (SRT-002).`);
  }
}

export class CollectionNotFoundError extends DomainError {
  constructor(identifier: string) {
    super(`Collection '${identifier}' was not found.`);
  }
}

export class CollectionAlreadyExistsError extends DomainError {
  constructor(public readonly companyUuid: string, public readonly collectionNumber: string) {
    super(`Collection '${collectionNumber}' already exists for Company '${companyUuid}'.`);
  }
}

export class CollectionAllocationExceedsInvoiceBalanceError extends DomainError {
  constructor(public readonly invoiceUuid: string, public readonly requested: string, public readonly remainingBalance: string) {
    super(`Allocation '${requested}' exceeds Invoice '${invoiceUuid}' remaining balance '${remainingBalance}' (COL-001).`);
  }
}

export class CollectionAllocationExceedsAvailableError extends DomainError {
  constructor(public readonly requested: string, public readonly unallocated: string) {
    super(`Total allocation '${requested}' exceeds Collection available amount '${unallocated}' (COL-003).`);
  }
}

export class CollectionInvoiceMismatchError extends DomainError {
  constructor(public readonly invoiceUuid: string) {
    super(`Invoice '${invoiceUuid}' does not belong to this Collection's Customer and Company or is not eligible.`);
  }
}

export class InvalidCollectionAmountError extends DomainError {
  constructor(message: string) {
    super(message);
  }
}

export class CollectionPostingFailedError extends DomainError {
  constructor(public readonly reason: string) {
    super(`Failed to post Collection Receipt Journal Entry: ${reason}`);
  }
}
