import { BankAccount, CreateBankAccountProps, UpdateBankAccountProps } from "../entities/bank-account.entity";
import { BankAccountStatus } from "../enums/bank-account-status.enum";
import { Receipt, CreateReceiptProps, UpdateReceiptProps } from "../entities/receipt.entity";
import { CreateReceiptAllocationProps } from "../entities/receipt-allocation.entity";
import { Payment, CreatePaymentProps, UpdatePaymentProps } from "../entities/payment.entity";
import { CreatePaymentAllocationProps } from "../entities/payment-allocation.entity";
import {
  BankReconciliation,
  CreateBankReconciliationProps,
  UpdateBankReconciliationProps,
} from "../entities/bank-reconciliation.entity";
import { CreateBankReconciliationLineProps } from "../entities/bank-reconciliation-line.entity";
import { Cheque, CreateChequeProps, UpdateChequeProps } from "../entities/cheque.entity";

export type RepositoryTransaction = unknown;

export interface IBankingRepository {
  createBankAccount(tenantId: bigint, props: CreateBankAccountProps, tx?: RepositoryTransaction): Promise<BankAccount>;
  updateBankAccount(
    tenantId: bigint,
    uuid: string,
    props: UpdateBankAccountProps,
    tx?: RepositoryTransaction,
  ): Promise<BankAccount>;
  findBankAccountByUuid(tenantId: bigint, uuid: string): Promise<BankAccount | null>;
  findBankAccountById(tenantId: bigint, id: bigint): Promise<BankAccount | null>;
  findBankAccountByGlAccountUuid(tenantId: bigint, accountUuid: string): Promise<BankAccount | null>;
  findBankAccountByName(tenantId: bigint, companyUuid: string, accountName: string): Promise<BankAccount | null>;
  listBankAccountsByCompany(
    tenantId: bigint,
    companyUuid: string,
    status?: BankAccountStatus,
  ): Promise<BankAccount[]>;

  createReceipt(
    tenantId: bigint,
    props: CreateReceiptProps,
    allocations: CreateReceiptAllocationProps[],
    tx?: RepositoryTransaction,
  ): Promise<Receipt>;
  updateReceipt(
    tenantId: bigint,
    uuid: string,
    props: UpdateReceiptProps,
    tx?: RepositoryTransaction,
  ): Promise<Receipt>;
  findReceiptByUuid(tenantId: bigint, uuid: string): Promise<Receipt | null>;
  findReceiptById(tenantId: bigint, id: bigint): Promise<Receipt | null>;
  findReceiptByNumber(tenantId: bigint, companyUuid: string, receiptNumber: string): Promise<Receipt | null>;
  listReceiptsByCompany(tenantId: bigint, companyUuid: string): Promise<Receipt[]>;

  createPayment(
    tenantId: bigint,
    props: CreatePaymentProps,
    allocations: CreatePaymentAllocationProps[],
    tx?: RepositoryTransaction,
  ): Promise<Payment>;
  updatePayment(
    tenantId: bigint,
    uuid: string,
    props: UpdatePaymentProps,
    tx?: RepositoryTransaction,
  ): Promise<Payment>;
  findPaymentByUuid(tenantId: bigint, uuid: string): Promise<Payment | null>;
  findPaymentById(tenantId: bigint, id: bigint): Promise<Payment | null>;
  findPaymentByNumber(tenantId: bigint, companyUuid: string, paymentNumber: string): Promise<Payment | null>;
  listPaymentsByCompany(tenantId: bigint, companyUuid: string): Promise<Payment[]>;

  createReconciliation(
    tenantId: bigint,
    props: CreateBankReconciliationProps,
    tx?: RepositoryTransaction,
  ): Promise<BankReconciliation>;
  updateReconciliation(
    tenantId: bigint,
    uuid: string,
    props: UpdateBankReconciliationProps,
    lines?: CreateBankReconciliationLineProps[],
    tx?: RepositoryTransaction,
  ): Promise<BankReconciliation>;
  setReconciliationLineJournalEntry(
    tenantId: bigint,
    lineUuid: string,
    journalEntryUuid: string,
    tx?: RepositoryTransaction,
  ): Promise<void>;
  findReconciliationByUuid(tenantId: bigint, uuid: string): Promise<BankReconciliation | null>;
  listReconciliationsByCompany(tenantId: bigint, companyUuid: string): Promise<BankReconciliation[]>;
  markReceiptReconciled(tenantId: bigint, receiptUuid: string, reconciledAt: Date, tx?: RepositoryTransaction): Promise<void>;
  markPaymentReconciled(tenantId: bigint, paymentUuid: string, reconciledAt: Date, tx?: RepositoryTransaction): Promise<void>;

  createCheque(tenantId: bigint, props: CreateChequeProps, tx?: RepositoryTransaction): Promise<Cheque>;
  updateCheque(tenantId: bigint, uuid: string, props: UpdateChequeProps, tx?: RepositoryTransaction): Promise<Cheque>;
  findChequeByUuid(tenantId: bigint, uuid: string): Promise<Cheque | null>;
  findChequeByNumber(tenantId: bigint, bankAccountId: bigint, chequeNumber: string): Promise<Cheque | null>;
  findChequeByReceiptId(tenantId: bigint, receiptId: bigint): Promise<Cheque | null>;
  findChequeByPaymentId(tenantId: bigint, paymentId: bigint): Promise<Cheque | null>;
  listChequesByCompany(tenantId: bigint, companyUuid: string): Promise<Cheque[]>;
}
