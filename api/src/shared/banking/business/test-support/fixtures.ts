import type {
  IAccountingBankAccountValidationContract,
  IAccountingJournalPostingContract,
} from "../../../accounting/module.manifest";
import type { IAuthorizationPermissionCheckContract } from "../../../authorization/module.manifest";
import { BankAccount } from "../../domain/entities/bank-account.entity";
import { Receipt } from "../../domain/entities/receipt.entity";
import { ReceiptAllocation } from "../../domain/entities/receipt-allocation.entity";
import { BankAccountStatus } from "../../domain/enums/bank-account-status.enum";
import { BankAccountType } from "../../domain/enums/bank-account-type.enum";
import { ReceiptPaymentMethod } from "../../domain/enums/receipt-payment-method.enum";
import { ReceiptSourceType } from "../../domain/enums/receipt-source-type.enum";
import { ReceiptStatus } from "../../domain/enums/receipt-status.enum";
import { Payment } from "../../domain/entities/payment.entity";
import { PaymentAllocation } from "../../domain/entities/payment-allocation.entity";
import { PaymentRecipientType } from "../../domain/enums/payment-recipient-type.enum";
import { PaymentStatus } from "../../domain/enums/payment-status.enum";
import { BankReconciliation } from "../../domain/entities/bank-reconciliation.entity";
import { BankReconciliationLine } from "../../domain/entities/bank-reconciliation-line.entity";
import { BankReconciliationLineType } from "../../domain/enums/bank-reconciliation-line-type.enum";
import { BankReconciliationStatus } from "../../domain/enums/bank-reconciliation-status.enum";
import { Cheque } from "../../domain/entities/cheque.entity";
import { ChequeDirection } from "../../domain/enums/cheque-direction.enum";
import { ChequeStatus } from "../../domain/enums/cheque-status.enum";
import { IBankingRepository } from "../../domain/interfaces/banking-repository.interface";
import { IClock } from "../../domain/interfaces/clock.interface";
import { ITransactionRunner } from "../../domain/interfaces/transaction-runner.interface";

export const ACTOR_USER_UUID = "00000000-0000-0000-0000-000000000077";

export function createFakeClock(now: Date = new Date("2027-03-10T00:00:00.000Z")): jest.Mocked<IClock> {
  return { now: jest.fn(() => now) };
}

export function createFakeTransactionRunner(): jest.Mocked<ITransactionRunner> {
  return {
    run: jest.fn((fn: (tx: unknown) => Promise<unknown>) => fn("fake-tx")),
  } as unknown as jest.Mocked<ITransactionRunner>;
}

export function createFakeAuthorizationPermissionCheckContract(
  grantedKeys?: readonly string[],
): jest.Mocked<IAuthorizationPermissionCheckContract> {
  return {
    hasPermission: jest.fn(async ({ permissionKey }) => grantedKeys === undefined || grantedKeys.includes(permissionKey)),
  };
}

export function createFakeAccountingBankAccountValidationContract(): jest.Mocked<IAccountingBankAccountValidationContract> {
  return {
    getAccountFacts: jest.fn(async (_input) => ({
      companyMatches: true,
      accountType: "ASSET" as const,
      status: "ACTIVE",
      isPostingAccount: true,
      currentBalance: "0.0000",
    })),
    isCurrencyActive: jest.fn(async (_currencyUuid) => true),
  };
}

export function createFakeAccountingJournalPostingContract(): jest.Mocked<IAccountingJournalPostingContract> {
  return {
    createAndPostJournalEntry: jest.fn(async (_input) => ({
      ok: true as const,
      journalEntryUuid: "00000000-0000-0000-0000-000000003199",
    })),
  };
}

export function createFakeBankingRepository(): jest.Mocked<IBankingRepository> {
  return {
    createBankAccount: jest.fn(),
    updateBankAccount: jest.fn(),
    findBankAccountByUuid: jest.fn(),
    findBankAccountById: jest.fn(),
    findBankAccountByGlAccountUuid: jest.fn(),
    findBankAccountByName: jest.fn(),
    listBankAccountsByCompany: jest.fn(),
    createReceipt: jest.fn(),
    updateReceipt: jest.fn(),
    findReceiptByUuid: jest.fn(),
    findReceiptById: jest.fn(),
    findReceiptByNumber: jest.fn(),
    listReceiptsByCompany: jest.fn(),
    createPayment: jest.fn(),
    updatePayment: jest.fn(),
    findPaymentByUuid: jest.fn(),
    findPaymentById: jest.fn(),
    findPaymentByNumber: jest.fn(),
    listPaymentsByCompany: jest.fn(),
    createReconciliation: jest.fn(),
    updateReconciliation: jest.fn(),
    setReconciliationLineJournalEntry: jest.fn(),
    findReconciliationByUuid: jest.fn(),
    listReconciliationsByCompany: jest.fn(),
    markReceiptReconciled: jest.fn(),
    markPaymentReconciled: jest.fn(),
    createCheque: jest.fn(),
    updateCheque: jest.fn(),
    findChequeByUuid: jest.fn(),
    findChequeByNumber: jest.fn(),
    findChequeByReceiptId: jest.fn(),
    findChequeByPaymentId: jest.fn(),
    listChequesByCompany: jest.fn(),
  };
}

export function createBankingDeps(grantedKeys?: readonly string[]) {
  return {
    repository: createFakeBankingRepository(),
    transactionRunner: createFakeTransactionRunner(),
    clock: createFakeClock(),
    authorizationPermissionCheck: createFakeAuthorizationPermissionCheckContract(grantedKeys),
    accountingValidation: createFakeAccountingBankAccountValidationContract(),
    accountingJournalPosting: createFakeAccountingJournalPostingContract(),
  };
}

export function buildBankAccount(overrides: Partial<BankAccount> = {}): BankAccount {
  const base = new BankAccount(
    1n,
    "00000000-0000-0000-0000-000000003001",
    1n,
    "00000000-0000-0000-0000-000000000100",
    "00000000-0000-0000-0000-00000000aa01",
    "00000000-0000-0000-0000-000000000900",
    "Operating Checking",
    "First National Bank",
    BankAccountType.Checking,
    "123456789012",
    "021000021",
    "Main Branch",
    "Primary operating account",
    BankAccountStatus.Active,
    null,
    new Date("2027-03-10T00:00:00.000Z"),
    new Date("2027-03-10T00:00:00.000Z"),
    null,
    null,
    null,
  );
  return Object.assign(Object.create(BankAccount.prototype), base, overrides) as BankAccount;
}

export function buildReceiptAllocation(overrides: Partial<ReceiptAllocation> = {}): ReceiptAllocation {
  const base = new ReceiptAllocation(
    11n,
    "00000000-0000-0000-0000-000000003111",
    1n,
    10n,
    "00000000-0000-0000-0000-000000001100",
    "42.4800",
    new Date("2027-03-11T00:00:00.000Z"),
    new Date("2027-03-11T00:00:00.000Z"),
    null,
    null,
    null,
  );
  return Object.assign(Object.create(ReceiptAllocation.prototype), base, overrides) as ReceiptAllocation;
}

export function buildReceipt(overrides: Partial<Receipt> = {}): Receipt {
  const base = new Receipt(
    10n,
    "00000000-0000-0000-0000-000000003110",
    1n,
    "00000000-0000-0000-0000-000000000100",
    1n,
    "RCP-2027-001",
    new Date("2027-03-11T00:00:00.000Z"),
    "00000000-0000-0000-0000-000000000900",
    ReceiptSourceType.Customer,
    "00000000-0000-0000-0000-000000000200",
    "00000000-0000-0000-0000-00000000aa02",
    null,
    ReceiptPaymentMethod.BankTransfer,
    "42.4800",
    "TXN-12345",
    "Customer payment for Invoice",
    ReceiptStatus.Draft,
    null,
    null,
    null,
    [buildReceiptAllocation()],
    new Date("2027-03-11T00:00:00.000Z"),
    new Date("2027-03-11T00:00:00.000Z"),
    null,
    null,
    null,
  );
  return Object.assign(Object.create(Receipt.prototype), base, overrides) as Receipt;
}

export const APPROVER_USER_UUID = "00000000-0000-0000-0000-000000000088";

export function buildPaymentAllocation(overrides: Partial<PaymentAllocation> = {}): PaymentAllocation {
  const base = new PaymentAllocation(
    21n,
    "00000000-0000-0000-0000-000000003211",
    1n,
    20n,
    "00000000-0000-0000-0000-000000002410",
    "29.5000",
    new Date("2027-03-12T00:00:00.000Z"),
    new Date("2027-03-12T00:00:00.000Z"),
    null,
    null,
    null,
  );
  return Object.assign(Object.create(PaymentAllocation.prototype), base, overrides) as PaymentAllocation;
}

export function buildPayment(overrides: Partial<Payment> = {}): Payment {
  const base = new Payment(
    20n,
    "00000000-0000-0000-0000-000000003210",
    1n,
    "00000000-0000-0000-0000-000000000100",
    1n,
    "PAY-2027-001",
    new Date("2027-03-12T00:00:00.000Z"),
    "00000000-0000-0000-0000-000000000900",
    PaymentRecipientType.Vendor,
    "00000000-0000-0000-0000-000000002001",
    null,
    "00000000-0000-0000-0000-00000000aa02",
    ReceiptPaymentMethod.BankTransfer,
    "29.5000",
    false,
    false,
    ACTOR_USER_UUID,
    null,
    null,
    "WIRE-9876",
    "Settle Global Steel Supplies bill",
    PaymentStatus.Draft,
    null,
    null,
    null,
    null,
    null,
    [buildPaymentAllocation()],
    new Date("2027-03-12T00:00:00.000Z"),
    new Date("2027-03-12T00:00:00.000Z"),
    null,
    null,
    null,
  );
  return Object.assign(Object.create(Payment.prototype), base, overrides) as Payment;
}

export function buildReconciliationLine(overrides: Partial<BankReconciliationLine> = {}): BankReconciliationLine {
  const base = new BankReconciliationLine(
    31n,
    "00000000-0000-0000-0000-000000003311",
    1n,
    30n,
    BankReconciliationLineType.BankFee,
    null,
    "Monthly bank service fee",
    "-150.0000",
    true,
    null,
    new Date("2027-03-31T00:00:00.000Z"),
    new Date("2027-03-31T00:00:00.000Z"),
    null,
    null,
    null,
  );
  return Object.assign(Object.create(BankReconciliationLine.prototype), base, overrides) as BankReconciliationLine;
}

export function buildReconciliation(overrides: Partial<BankReconciliation> = {}): BankReconciliation {
  const base = new BankReconciliation(
    30n,
    "00000000-0000-0000-0000-000000003310",
    1n,
    "00000000-0000-0000-0000-000000000100",
    1n,
    null,
    new Date("2027-03-31T00:00:00.000Z"),
    "49850.0000",
    "50000.0000",
    "50000.0000",
    "0.0000",
    "150.0000",
    BankReconciliationStatus.InProgress,
    ACTOR_USER_UUID,
    null,
    null,
    null,
    "March statement",
    [],
    new Date("2027-03-31T00:00:00.000Z"),
    new Date("2027-03-31T00:00:00.000Z"),
    null,
    null,
    null,
  );
  return Object.assign(Object.create(BankReconciliation.prototype), base, overrides) as BankReconciliation;
}

export function buildCheque(overrides: Partial<Cheque> = {}): Cheque {
  const base = new Cheque(
    40n,
    "00000000-0000-0000-0000-000000003410",
    1n,
    "00000000-0000-0000-0000-000000000100",
    1n,
    10n,
    null,
    "CHQ-000101",
    ChequeDirection.Incoming,
    new Date("2027-03-11T00:00:00.000Z"),
    new Date("2027-03-15T00:00:00.000Z"),
    "42.4800",
    ChequeStatus.Issued,
    null,
    null,
    null,
    null,
    null,
    "Customer cheque from Collection",
    new Date("2027-03-11T00:00:00.000Z"),
    new Date("2027-03-11T00:00:00.000Z"),
    null,
    null,
    null,
  );
  return Object.assign(Object.create(Cheque.prototype), base, overrides) as Cheque;
}
