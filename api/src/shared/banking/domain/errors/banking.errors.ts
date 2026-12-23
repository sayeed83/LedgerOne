/** Typed error hierarchy for the Banking module (05_CODING_STANDARDS.md Ch.18.3). */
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

export class BankAccountNotFoundError extends DomainError {
  constructor(identifier: string) {
    super(`Bank Account '${identifier}' was not found.`);
  }
}

export class BankAccountNameAlreadyExistsError extends DomainError {
  constructor(public readonly companyUuid: string, public readonly accountName: string) {
    super(`Bank Account '${accountName}' already exists for Company '${companyUuid}'.`);
  }
}

export class BankAccountGlAccountAlreadyMappedError extends DomainError {
  constructor(public readonly accountUuid: string) {
    super(`GL Account '${accountUuid}' is already mapped to another Bank Account (BNK-001).`);
  }
}

export class BankAccountInvalidGlAccountError extends DomainError {
  constructor(message: string) {
    super(message);
  }
}

export class BankAccountInvalidCurrencyError extends DomainError {
  constructor(public readonly currencyUuid: string) {
    super(`Currency '${currencyUuid}' does not exist or is not Active (Ch.61.8).`);
  }
}

export class BankAccountValidationError extends DomainError {
  constructor(message: string) {
    super(message);
  }
}

export class InvalidBankAccountStatusTransitionError extends DomainError {
  constructor(public readonly fromStatus: string, public readonly toStatus: string) {
    super(`Cannot transition Bank Account from '${fromStatus}' to '${toStatus}'.`);
  }
}

export class BankAccountNonZeroBalanceError extends DomainError {
  constructor(public readonly bankAccountUuid: string, public readonly balance: string) {
    super(`Bank Account '${bankAccountUuid}' cannot be deactivated while it has a non-zero balance (${balance}) (BNK-002).`);
  }
}

export class ReceiptNotFoundError extends DomainError {
  constructor(identifier: string) {
    super(`Receipt '${identifier}' was not found.`);
  }
}

export class ReceiptAlreadyExistsError extends DomainError {
  constructor(public readonly companyUuid: string, public readonly receiptNumber: string) {
    super(`Receipt '${receiptNumber}' already exists for Company '${companyUuid}'.`);
  }
}

export class ReceiptBankAccountNotActiveError extends DomainError {
  constructor(public readonly bankAccountUuid: string, public readonly status: string) {
    super(`Bank Account '${bankAccountUuid}' in status '${status}' is not Active for Receipts (RCP-001, Ch.62.8).`);
  }
}

export class ReceiptValidationError extends DomainError {
  constructor(message: string) {
    super(message);
  }
}

export class ReceiptAllocationExceedsAmountError extends DomainError {
  constructor(public readonly allocatedTotal: string, public readonly receiptAmount: string) {
    super(`Total allocated amount (${allocatedTotal}) exceeds Receipt amount (${receiptAmount}) (RCP-002).`);
  }
}

export class InvalidReceiptStatusTransitionError extends DomainError {
  constructor(public readonly fromStatus: string, public readonly toStatus: string) {
    super(`Cannot transition Receipt from '${fromStatus}' to '${toStatus}'.`);
  }
}

export class ReceiptPostingFailedError extends DomainError {
  constructor(public readonly reason: string) {
    super(`Failed to post Receipt Journal Entry: ${reason} (RCP-003).`);
  }
}

export class PaymentNotFoundError extends DomainError {
  constructor(identifier: string) {
    super(`Payment '${identifier}' was not found.`);
  }
}

export class PaymentAlreadyExistsError extends DomainError {
  constructor(public readonly companyUuid: string, public readonly paymentNumber: string) {
    super(`Payment '${paymentNumber}' already exists for Company '${companyUuid}'.`);
  }
}

export class PaymentBankAccountNotActiveError extends DomainError {
  constructor(public readonly bankAccountUuid: string, public readonly status: string) {
    super(`Bank Account '${bankAccountUuid}' in status '${status}' is not Active for Payments (PAY-001).`);
  }
}

export class PaymentInsufficientBalanceError extends DomainError {
  constructor(public readonly availableBalance: string, public readonly paymentAmount: string) {
    super(`Insufficient Bank Account balance (${availableBalance}) for Payment amount (${paymentAmount}) (PAY-001).`);
  }
}

export class PaymentValidationError extends DomainError {
  constructor(message: string) {
    super(message);
  }
}

export class PaymentAllocationExceedsAmountError extends DomainError {
  constructor(public readonly allocatedTotal: string, public readonly paymentAmount: string) {
    super(`Total allocated amount (${allocatedTotal}) exceeds Payment amount (${paymentAmount}) (PAY-002).`);
  }
}

export class PaymentApprovalRequiredError extends DomainError {
  constructor(public readonly paymentNumber: string) {
    super(`Payment '${paymentNumber}' requires approval before posting (PAY-003).`);
  }
}

export class PaymentSelfApprovalError extends DomainError {
  constructor(public readonly userUuid: string) {
    super(`Payment initiator '${userUuid}' cannot approve or reject their own Payment (PAY-004, APR-002).`);
  }
}

export class InvalidPaymentStatusTransitionError extends DomainError {
  constructor(public readonly fromStatus: string, public readonly toStatus: string) {
    super(`Cannot transition Payment from '${fromStatus}' to '${toStatus}'.`);
  }
}

export class PaymentPostingFailedError extends DomainError {
  constructor(public readonly reason: string) {
    super(`Failed to post Payment Journal Entry: ${reason}`);
  }
}

export class BankReconciliationNotFoundError extends DomainError {
  constructor(identifier: string) {
    super(`Bank Reconciliation '${identifier}' was not found.`);
  }
}

export class BankReconciliationLineNotFoundError extends DomainError {
  constructor(identifier: string) {
    super(`Bank Reconciliation line '${identifier}' was not found.`);
  }
}

export class BankReconciliationValidationError extends DomainError {
  constructor(message: string) {
    super(message);
  }
}

export class BankReconciliationNotBalancedError extends DomainError {
  constructor(public readonly differenceAmount: string) {
    super(`Bank Reconciliation cannot be completed while difference amount (${differenceAmount}) is non-zero (REC-002, Ch.64.8).`);
  }
}

export class BankReconciliationSelfApprovalError extends DomainError {
  constructor(public readonly userUuid: string) {
    super(`Reconciliation preparer '${userUuid}' cannot approve/finalize their own reconciliation (REC-003, §64.13).`);
  }
}

export class InvalidBankReconciliationStatusTransitionError extends DomainError {
  constructor(public readonly fromStatus: string, public readonly toStatus: string) {
    super(`Cannot transition Bank Reconciliation from '${fromStatus}' to '${toStatus}'.`);
  }
}

export class BankReconciliationAdjustmentFailedError extends DomainError {
  constructor(public readonly reason: string) {
    super(`Failed to post adjusting Journal Entry for Bank Reconciliation: ${reason}`);
  }
}

export class ChequeNotFoundError extends DomainError {
  constructor(identifier: string) {
    super(`Cheque '${identifier}' was not found.`);
  }
}

export class ChequeAlreadyExistsError extends DomainError {
  constructor(public readonly bankAccountUuid: string, public readonly chequeNumber: string) {
    super(`Cheque number '${chequeNumber}' already exists for Bank Account '${bankAccountUuid}' (Ch.65.8).`);
  }
}

export class ChequeReferenceError extends DomainError {
  constructor(message: string) {
    super(message);
  }
}

export class InvalidChequeStatusTransitionError extends DomainError {
  constructor(public readonly fromStatus: string, public readonly toStatus: string) {
    super(`Cannot transition Cheque from '${fromStatus}' to '${toStatus}'.`);
  }
}

export class ChequeReversalFailedError extends DomainError {
  constructor(public readonly reason: string) {
    super(`Failed to post Cheque reversing Journal Entry: ${reason} (CHQ-002/CHQ-003).`);
  }
}
