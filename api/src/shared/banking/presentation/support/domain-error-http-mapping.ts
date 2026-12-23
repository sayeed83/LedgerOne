import {
  BankAccountGlAccountAlreadyMappedError,
  BankAccountInvalidCurrencyError,
  BankAccountInvalidGlAccountError,
  BankAccountNameAlreadyExistsError,
  BankAccountNonZeroBalanceError,
  BankAccountNotFoundError,
  BankAccountValidationError,
  DomainError,
  InvalidBankAccountStatusTransitionError,
  PermissionDeniedError,
  ReceiptNotFoundError,
  ReceiptAlreadyExistsError,
  ReceiptBankAccountNotActiveError,
  ReceiptValidationError,
  ReceiptAllocationExceedsAmountError,
  InvalidReceiptStatusTransitionError,
  ReceiptPostingFailedError,
  PaymentNotFoundError,
  PaymentAlreadyExistsError,
  PaymentBankAccountNotActiveError,
  PaymentInsufficientBalanceError,
  PaymentValidationError,
  PaymentAllocationExceedsAmountError,
  PaymentApprovalRequiredError,
  PaymentSelfApprovalError,
  InvalidPaymentStatusTransitionError,
  PaymentPostingFailedError,
  BankReconciliationNotFoundError,
  BankReconciliationLineNotFoundError,
  BankReconciliationValidationError,
  BankReconciliationNotBalancedError,
  BankReconciliationSelfApprovalError,
  InvalidBankReconciliationStatusTransitionError,
  BankReconciliationAdjustmentFailedError,
  ChequeNotFoundError,
  ChequeAlreadyExistsError,
  ChequeReferenceError,
  InvalidChequeStatusTransitionError,
  ChequeReversalFailedError,
} from "../../business/banking-errors";

export interface HttpErrorMapping {
  status: number;
  code: string;
}

export function mapDomainErrorToHttp(error: DomainError): HttpErrorMapping {
  if (error instanceof PermissionDeniedError) {
    return { status: 403, code: "AUTHZ_PERMISSION_DENIED" };
  }
  if (error instanceof BankAccountNotFoundError) {
    return { status: 404, code: "BNK_BANK_ACCOUNT_NOT_FOUND" };
  }
  if (error instanceof BankAccountNameAlreadyExistsError) {
    return { status: 409, code: "BNK_BANK_ACCOUNT_NAME_EXISTS" };
  }
  if (error instanceof BankAccountGlAccountAlreadyMappedError) {
    return { status: 409, code: "BNK_GL_ACCOUNT_ALREADY_MAPPED" };
  }
  if (error instanceof InvalidBankAccountStatusTransitionError) {
    return { status: 409, code: "BNK_INVALID_BANK_ACCOUNT_STATUS_TRANSITION" };
  }
  if (error instanceof BankAccountNonZeroBalanceError) {
    return { status: 409, code: "BNK_BANK_ACCOUNT_NON_ZERO_BALANCE" };
  }
  if (error instanceof BankAccountInvalidGlAccountError) {
    return { status: 422, code: "BNK_INVALID_GL_ACCOUNT" };
  }
  if (error instanceof BankAccountInvalidCurrencyError) {
    return { status: 422, code: "BNK_INVALID_CURRENCY" };
  }
  if (error instanceof BankAccountValidationError) {
    return { status: 422, code: "BNK_VALIDATION_ERROR" };
  }
  if (error instanceof ReceiptNotFoundError) {
    return { status: 404, code: "BNK_RECEIPT_NOT_FOUND" };
  }
  if (error instanceof ReceiptAlreadyExistsError) {
    return { status: 409, code: "BNK_RECEIPT_ALREADY_EXISTS" };
  }
  if (error instanceof ReceiptBankAccountNotActiveError) {
    return { status: 409, code: "BNK_RECEIPT_BANK_ACCOUNT_NOT_ACTIVE" };
  }
  if (error instanceof InvalidReceiptStatusTransitionError) {
    return { status: 409, code: "BNK_INVALID_RECEIPT_STATUS_TRANSITION" };
  }
  if (error instanceof ReceiptAllocationExceedsAmountError) {
    return { status: 422, code: "BNK_RECEIPT_ALLOCATION_EXCEEDS_AMOUNT" };
  }
  if (error instanceof ReceiptPostingFailedError) {
    return { status: 422, code: "BNK_RECEIPT_POSTING_FAILED" };
  }
  if (error instanceof ReceiptValidationError) {
    return { status: 422, code: "BNK_RECEIPT_VALIDATION_ERROR" };
  }
  if (error instanceof PaymentNotFoundError) {
    return { status: 404, code: "BNK_PAYMENT_NOT_FOUND" };
  }
  if (error instanceof PaymentAlreadyExistsError) {
    return { status: 409, code: "BNK_PAYMENT_ALREADY_EXISTS" };
  }
  if (error instanceof PaymentBankAccountNotActiveError) {
    return { status: 409, code: "BNK_PAYMENT_BANK_ACCOUNT_NOT_ACTIVE" };
  }
  if (error instanceof PaymentInsufficientBalanceError) {
    return { status: 409, code: "BNK_PAYMENT_INSUFFICIENT_BALANCE" };
  }
  if (error instanceof PaymentApprovalRequiredError) {
    return { status: 409, code: "BNK_PAYMENT_APPROVAL_REQUIRED" };
  }
  if (error instanceof InvalidPaymentStatusTransitionError) {
    return { status: 409, code: "BNK_INVALID_PAYMENT_STATUS_TRANSITION" };
  }
  if (error instanceof PaymentSelfApprovalError) {
    return { status: 403, code: "BNK_PAYMENT_SELF_APPROVAL" };
  }
  if (error instanceof PaymentAllocationExceedsAmountError) {
    return { status: 422, code: "BNK_PAYMENT_ALLOCATION_EXCEEDS_AMOUNT" };
  }
  if (error instanceof PaymentPostingFailedError) {
    return { status: 422, code: "BNK_PAYMENT_POSTING_FAILED" };
  }
  if (error instanceof PaymentValidationError) {
    return { status: 422, code: "BNK_PAYMENT_VALIDATION_ERROR" };
  }
  if (error instanceof BankReconciliationNotFoundError) {
    return { status: 404, code: "BNK_RECONCILIATION_NOT_FOUND" };
  }
  if (error instanceof BankReconciliationLineNotFoundError) {
    return { status: 404, code: "BNK_RECONCILIATION_LINE_NOT_FOUND" };
  }
  if (error instanceof InvalidBankReconciliationStatusTransitionError) {
    return { status: 409, code: "BNK_INVALID_RECONCILIATION_STATUS_TRANSITION" };
  }
  if (error instanceof BankReconciliationNotBalancedError) {
    return { status: 409, code: "BNK_RECONCILIATION_NOT_BALANCED" };
  }
  if (error instanceof BankReconciliationSelfApprovalError) {
    return { status: 403, code: "BNK_RECONCILIATION_SELF_APPROVAL" };
  }
  if (error instanceof BankReconciliationAdjustmentFailedError) {
    return { status: 422, code: "BNK_RECONCILIATION_ADJUSTMENT_FAILED" };
  }
  if (error instanceof BankReconciliationValidationError) {
    return { status: 422, code: "BNK_RECONCILIATION_VALIDATION_ERROR" };
  }
  if (error instanceof ChequeNotFoundError) {
    return { status: 404, code: "BNK_CHEQUE_NOT_FOUND" };
  }
  if (error instanceof ChequeAlreadyExistsError) {
    return { status: 409, code: "BNK_CHEQUE_ALREADY_EXISTS" };
  }
  if (error instanceof InvalidChequeStatusTransitionError) {
    return { status: 409, code: "BNK_INVALID_CHEQUE_STATUS_TRANSITION" };
  }
  if (error instanceof ChequeReversalFailedError) {
    return { status: 422, code: "BNK_CHEQUE_REVERSAL_FAILED" };
  }
  if (error instanceof ChequeReferenceError) {
    return { status: 422, code: "BNK_CHEQUE_REFERENCE_ERROR" };
  }
  return { status: 422, code: "BNK_DOMAIN_ERROR" };
}
