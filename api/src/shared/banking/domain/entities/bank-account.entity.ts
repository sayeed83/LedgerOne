import { BankAccountStatus } from "../enums/bank-account-status.enum";
import { BankAccountType } from "../enums/bank-account-type.enum";

/** Domain entity for a Bank Account (00_BUSINESS_RULES.md Ch.61, ADR-024). */
export class BankAccount {
  constructor(
    public readonly id: bigint,
    public readonly uuid: string,
    public readonly tenantId: bigint,
    public readonly companyUuid: string,
    public readonly accountUuid: string,
    public readonly currencyUuid: string,
    public readonly accountName: string,
    public readonly bankName: string,
    public readonly accountType: BankAccountType,
    public readonly accountNumber: string,
    public readonly routingCode: string | null,
    public readonly branchName: string | null,
    public readonly notes: string | null,
    public readonly status: BankAccountStatus,
    public readonly deactivatedAt: Date | null,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
    public readonly createdBy: bigint | null,
    public readonly updatedBy: bigint | null,
    public readonly deletedAt: Date | null,
  ) {}
}

export interface CreateBankAccountProps {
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
  createdBy?: bigint | null;
}

export interface UpdateBankAccountProps {
  accountName?: string;
  bankName?: string;
  accountType?: BankAccountType;
  accountNumber?: string;
  routingCode?: string | null;
  branchName?: string | null;
  notes?: string | null;
  status?: BankAccountStatus;
  deactivatedAt?: Date | null;
  updatedBy?: bigint | null;
}
