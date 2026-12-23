// Mirrors api/src/shared/banking/presentation/dto/ for Chapter 61 — Bank Accounts (ADR-024).

export enum BankAccountStatus {
  Active = "ACTIVE",
  Inactive = "INACTIVE",
}

export enum BankAccountType {
  Checking = "CHECKING",
  Savings = "SAVINGS",
  PettyCash = "PETTY_CASH",
}

export interface BankAccountResponseDto {
  uuid: string;
  companyUuid: string;
  accountUuid: string;
  currencyUuid: string;
  accountName: string;
  bankName: string;
  accountType: BankAccountType;
  accountNumberMasked: string;
  routingCode: string | null;
  branchName: string | null;
  notes: string | null;
  status: BankAccountStatus;
  deactivatedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateBankAccountDto {
  companyUuid: string;
  accountUuid: string;
  currencyUuid: string;
  accountName: string;
  bankName: string;
  accountType: BankAccountType;
  accountNumber: string;
  routingCode?: string | null;
  branchName?: string | null;
  notes?: string | null;
}

export interface UpdateBankAccountDto {
  accountName?: string;
  bankName?: string;
  accountType?: BankAccountType;
  accountNumber?: string;
  routingCode?: string | null;
  branchName?: string | null;
  notes?: string | null;
}
