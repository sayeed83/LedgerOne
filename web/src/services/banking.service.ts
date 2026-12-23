import type {
  BankAccountResponseDto,
  BankAccountStatus,
  BankReconciliationResponseDto,
  ChequeResponseDto,
  CreateBankAccountDto,
  CreateBankReconciliationDto,
  CreateChequeDto,
  CreatePaymentDto,
  CreateReceiptDto,
  MatchBankReconciliationDto,
  PaymentResponseDto,
  ReceiptResponseDto,
  UpdateBankAccountDto,
} from "@ledgerone/shared-types";
import { apiClient } from "./api-client";

interface Envelope<T> {
  data: T;
}

// --- Bank Accounts --- (resource-named mount at `/api/v1/bank-accounts`, ADR-024)

export async function listBankAccountsByCompany(
  companyUuid: string,
  status?: BankAccountStatus,
): Promise<BankAccountResponseDto[]> {
  const response = await apiClient.get<Envelope<BankAccountResponseDto[]>>("/bank-accounts", {
    params: status ? { companyUuid, status } : { companyUuid },
  });
  return response.data.data;
}

export async function getBankAccount(bankAccountUuid: string): Promise<BankAccountResponseDto> {
  const response = await apiClient.get<Envelope<BankAccountResponseDto>>(`/bank-accounts/${bankAccountUuid}`);
  return response.data.data;
}

export async function createBankAccount(payload: CreateBankAccountDto): Promise<BankAccountResponseDto> {
  const response = await apiClient.post<Envelope<BankAccountResponseDto>>("/bank-accounts", payload);
  return response.data.data;
}

export async function updateBankAccount(
  bankAccountUuid: string,
  payload: UpdateBankAccountDto,
): Promise<BankAccountResponseDto> {
  const response = await apiClient.put<Envelope<BankAccountResponseDto>>(
    `/bank-accounts/${bankAccountUuid}`,
    payload,
  );
  return response.data.data;
}

export async function deactivateBankAccount(bankAccountUuid: string): Promise<BankAccountResponseDto> {
  const response = await apiClient.post<Envelope<BankAccountResponseDto>>(
    `/bank-accounts/${bankAccountUuid}/deactivate`,
  );
  return response.data.data;
}

// --- Receipts --- (resource-named mount at `/api/v1/receipts`, ADR-025)

export async function listReceiptsByCompany(companyUuid: string): Promise<ReceiptResponseDto[]> {
  const response = await apiClient.get<Envelope<ReceiptResponseDto[]>>("/receipts", {
    params: { companyUuid },
  });
  return response.data.data;
}

export async function getReceipt(receiptUuid: string): Promise<ReceiptResponseDto> {
  const response = await apiClient.get<Envelope<ReceiptResponseDto>>(`/receipts/${receiptUuid}`);
  return response.data.data;
}

export async function createReceipt(payload: CreateReceiptDto): Promise<ReceiptResponseDto> {
  const response = await apiClient.post<Envelope<ReceiptResponseDto>>("/receipts", payload);
  return response.data.data;
}

export async function postReceipt(receiptUuid: string): Promise<ReceiptResponseDto> {
  const response = await apiClient.post<Envelope<ReceiptResponseDto>>(`/receipts/${receiptUuid}/post`);
  return response.data.data;
}

// --- Payments --- (resource-named mount at `/api/v1/payments`, ADR-026)

export async function listPaymentsByCompany(companyUuid: string): Promise<PaymentResponseDto[]> {
  const response = await apiClient.get<Envelope<PaymentResponseDto[]>>("/payments", {
    params: { companyUuid },
  });
  return response.data.data;
}

export async function getPayment(paymentUuid: string): Promise<PaymentResponseDto> {
  const response = await apiClient.get<Envelope<PaymentResponseDto>>(`/payments/${paymentUuid}`);
  return response.data.data;
}

export async function createPayment(payload: CreatePaymentDto): Promise<PaymentResponseDto> {
  const response = await apiClient.post<Envelope<PaymentResponseDto>>("/payments", payload);
  return response.data.data;
}

export async function submitPayment(paymentUuid: string): Promise<PaymentResponseDto> {
  const response = await apiClient.post<Envelope<PaymentResponseDto>>(`/payments/${paymentUuid}/submit`);
  return response.data.data;
}

export async function approvePayment(paymentUuid: string): Promise<PaymentResponseDto> {
  const response = await apiClient.post<Envelope<PaymentResponseDto>>(`/payments/${paymentUuid}/approve`);
  return response.data.data;
}

export async function rejectPayment(
  paymentUuid: string,
  rejectionReason?: string | null,
): Promise<PaymentResponseDto> {
  const response = await apiClient.post<Envelope<PaymentResponseDto>>(`/payments/${paymentUuid}/reject`, {
    rejectionReason: rejectionReason ?? null,
  });
  return response.data.data;
}

export async function postPayment(paymentUuid: string): Promise<PaymentResponseDto> {
  const response = await apiClient.post<Envelope<PaymentResponseDto>>(`/payments/${paymentUuid}/post`);
  return response.data.data;
}

// --- Bank Reconciliations --- (resource-named mount at `/api/v1/bank-reconciliations`, ADR-027)

export async function listReconciliationsByCompany(
  companyUuid: string,
): Promise<BankReconciliationResponseDto[]> {
  const response = await apiClient.get<Envelope<BankReconciliationResponseDto[]>>("/bank-reconciliations", {
    params: { companyUuid },
  });
  return response.data.data;
}

export async function getReconciliation(reconciliationUuid: string): Promise<BankReconciliationResponseDto> {
  const response = await apiClient.get<Envelope<BankReconciliationResponseDto>>(
    `/bank-reconciliations/${reconciliationUuid}`,
  );
  return response.data.data;
}

export async function createReconciliation(
  payload: CreateBankReconciliationDto,
): Promise<BankReconciliationResponseDto> {
  const response = await apiClient.post<Envelope<BankReconciliationResponseDto>>("/bank-reconciliations", payload);
  return response.data.data;
}

export async function matchReconciliation(
  reconciliationUuid: string,
  payload: MatchBankReconciliationDto,
): Promise<BankReconciliationResponseDto> {
  const response = await apiClient.post<Envelope<BankReconciliationResponseDto>>(
    `/bank-reconciliations/${reconciliationUuid}/match`,
    payload,
  );
  return response.data.data;
}

export async function postReconciliationAdjustment(
  reconciliationUuid: string,
  lineUuid: string,
  counterAccountUuid: string,
): Promise<BankReconciliationResponseDto> {
  const response = await apiClient.post<Envelope<BankReconciliationResponseDto>>(
    `/bank-reconciliations/${reconciliationUuid}/lines/${lineUuid}/post-adjustment`,
    { counterAccountUuid },
  );
  return response.data.data;
}

export async function completeReconciliation(
  reconciliationUuid: string,
): Promise<BankReconciliationResponseDto> {
  const response = await apiClient.post<Envelope<BankReconciliationResponseDto>>(
    `/bank-reconciliations/${reconciliationUuid}/complete`,
  );
  return response.data.data;
}

// --- Cheques --- (resource-named mount at `/api/v1/cheques`, ADR-028)

export async function listChequesByCompany(companyUuid: string): Promise<ChequeResponseDto[]> {
  const response = await apiClient.get<Envelope<ChequeResponseDto[]>>("/cheques", {
    params: { companyUuid },
  });
  return response.data.data;
}

export async function getCheque(chequeUuid: string): Promise<ChequeResponseDto> {
  const response = await apiClient.get<Envelope<ChequeResponseDto>>(`/cheques/${chequeUuid}`);
  return response.data.data;
}

export async function createCheque(payload: CreateChequeDto): Promise<ChequeResponseDto> {
  const response = await apiClient.post<Envelope<ChequeResponseDto>>("/cheques", payload);
  return response.data.data;
}

export async function clearCheque(chequeUuid: string): Promise<ChequeResponseDto> {
  const response = await apiClient.post<Envelope<ChequeResponseDto>>(`/cheques/${chequeUuid}/clear`);
  return response.data.data;
}

export async function bounceCheque(chequeUuid: string, reason?: string | null): Promise<ChequeResponseDto> {
  const response = await apiClient.post<Envelope<ChequeResponseDto>>(`/cheques/${chequeUuid}/bounce`, {
    reason: reason ?? null,
  });
  return response.data.data;
}

export async function cancelCheque(chequeUuid: string, reason?: string | null): Promise<ChequeResponseDto> {
  const response = await apiClient.post<Envelope<ChequeResponseDto>>(`/cheques/${chequeUuid}/cancel`, {
    reason: reason ?? null,
  });
  return response.data.data;
}
