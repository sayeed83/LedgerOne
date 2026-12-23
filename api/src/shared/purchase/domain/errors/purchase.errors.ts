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
