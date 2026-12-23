import { randomUUID } from "crypto";
import { prisma, PrismaTransactionClient } from "../../../database/client";
import {
  BankAccount as BankAccountModel,
  BankAccountStatus as PrismaBankAccountStatus,
  BankAccountType as PrismaBankAccountType,
  Receipt as ReceiptModel,
  ReceiptAllocation as ReceiptAllocationModel,
  ReceiptPaymentMethod as PrismaReceiptPaymentMethod,
  ReceiptSourceType as PrismaReceiptSourceType,
  ReceiptStatus as PrismaReceiptStatus,
  Payment as PaymentModel,
  PaymentAllocation as PaymentAllocationModel,
  PaymentRecipientType as PrismaPaymentRecipientType,
  PaymentStatus as PrismaPaymentStatus,
  BankReconciliation as BankReconciliationModel,
  BankReconciliationLine as BankReconciliationLineModel,
  BankReconciliationLineType as PrismaBankReconciliationLineType,
  BankReconciliationStatus as PrismaBankReconciliationStatus,
  Cheque as ChequeModel,
  ChequeDirection as PrismaChequeDirection,
  ChequeStatus as PrismaChequeStatus,
} from "../../../database/generated/client";
import { BankAccount, CreateBankAccountProps, UpdateBankAccountProps } from "../domain/entities/bank-account.entity";
import { Receipt, CreateReceiptProps, UpdateReceiptProps } from "../domain/entities/receipt.entity";
import { ReceiptAllocation, CreateReceiptAllocationProps } from "../domain/entities/receipt-allocation.entity";
import { Payment, CreatePaymentProps, UpdatePaymentProps } from "../domain/entities/payment.entity";
import { PaymentAllocation, CreatePaymentAllocationProps } from "../domain/entities/payment-allocation.entity";
import {
  BankReconciliation,
  CreateBankReconciliationProps,
  UpdateBankReconciliationProps,
} from "../domain/entities/bank-reconciliation.entity";
import {
  BankReconciliationLine,
  CreateBankReconciliationLineProps,
} from "../domain/entities/bank-reconciliation-line.entity";
import { Cheque, CreateChequeProps, UpdateChequeProps } from "../domain/entities/cheque.entity";
import { BankAccountStatus } from "../domain/enums/bank-account-status.enum";
import { BankAccountType } from "../domain/enums/bank-account-type.enum";
import { ReceiptPaymentMethod } from "../domain/enums/receipt-payment-method.enum";
import { ReceiptSourceType } from "../domain/enums/receipt-source-type.enum";
import { ReceiptStatus } from "../domain/enums/receipt-status.enum";
import { PaymentRecipientType } from "../domain/enums/payment-recipient-type.enum";
import { PaymentStatus } from "../domain/enums/payment-status.enum";
import { BankReconciliationLineType } from "../domain/enums/bank-reconciliation-line-type.enum";
import { BankReconciliationStatus } from "../domain/enums/bank-reconciliation-status.enum";
import { ChequeDirection } from "../domain/enums/cheque-direction.enum";
import { ChequeStatus } from "../domain/enums/cheque-status.enum";
import {
  BankAccountNotFoundError,
  BankReconciliationNotFoundError,
  ChequeNotFoundError,
  PaymentNotFoundError,
  ReceiptNotFoundError,
} from "../domain/errors/banking.errors";
import { IBankingRepository, RepositoryTransaction } from "../domain/interfaces/banking-repository.interface";

function toBankAccountDomain(row: BankAccountModel): BankAccount {
  return new BankAccount(
    row.id,
    row.uuid,
    row.tenantId,
    row.companyUuid,
    row.accountUuid,
    row.currencyUuid,
    row.accountName,
    row.bankName,
    row.accountType as unknown as BankAccountType,
    row.accountNumber,
    row.routingCode,
    row.branchName,
    row.notes,
    row.status as unknown as BankAccountStatus,
    row.deactivatedAt,
    row.createdAt,
    row.updatedAt,
    row.createdBy,
    row.updatedBy,
    row.deletedAt,
  );
}

function toReceiptAllocationDomain(row: ReceiptAllocationModel): ReceiptAllocation {
  return new ReceiptAllocation(
    row.id,
    row.uuid,
    row.tenantId,
    row.receiptId,
    row.invoiceUuid,
    row.allocatedAmount.toFixed(),
    row.createdAt,
    row.updatedAt,
    row.createdBy,
    row.updatedBy,
    row.deletedAt,
  );
}

function toReceiptDomain(row: ReceiptModel & { allocations: ReceiptAllocationModel[] }): Receipt {
  return new Receipt(
    row.id,
    row.uuid,
    row.tenantId,
    row.companyUuid,
    row.bankAccountId,
    row.receiptNumber,
    row.receiptDate,
    row.currencyUuid,
    row.sourceType as unknown as ReceiptSourceType,
    row.customerUuid,
    row.counterAccountUuid,
    row.collectionUuid,
    row.paymentMethod as unknown as ReceiptPaymentMethod,
    row.amount.toFixed(),
    row.referenceNumber,
    row.notes,
    row.status as unknown as ReceiptStatus,
    row.journalEntryUuid,
    row.postedAt,
    row.reconciledAt,
    row.allocations.map(toReceiptAllocationDomain),
    row.createdAt,
    row.updatedAt,
    row.createdBy,
    row.updatedBy,
    row.deletedAt,
  );
}

function toPaymentAllocationDomain(row: PaymentAllocationModel): PaymentAllocation {
  return new PaymentAllocation(
    row.id,
    row.uuid,
    row.tenantId,
    row.paymentId,
    row.purchaseInvoiceUuid,
    row.allocatedAmount.toFixed(),
    row.createdAt,
    row.updatedAt,
    row.createdBy,
    row.updatedBy,
    row.deletedAt,
  );
}

function toPaymentDomain(row: PaymentModel & { allocations: PaymentAllocationModel[] }): Payment {
  return new Payment(
    row.id,
    row.uuid,
    row.tenantId,
    row.companyUuid,
    row.bankAccountId,
    row.paymentNumber,
    row.paymentDate,
    row.currencyUuid,
    row.recipientType as unknown as PaymentRecipientType,
    row.vendorUuid,
    row.employeeUuid,
    row.counterAccountUuid,
    row.paymentMethod as unknown as ReceiptPaymentMethod,
    row.amount.toFixed(),
    row.allowOverdraft,
    row.requiresApproval,
    row.initiatorUserUuid,
    row.approverUserUuid,
    row.rejectionReason,
    row.referenceNumber,
    row.notes,
    row.status as unknown as PaymentStatus,
    row.journalEntryUuid,
    row.submittedAt,
    row.decidedAt,
    row.postedAt,
    row.reconciledAt,
    row.allocations.map(toPaymentAllocationDomain),
    row.createdAt,
    row.updatedAt,
    row.createdBy,
    row.updatedBy,
    row.deletedAt,
  );
}

function toReconciliationLineDomain(row: BankReconciliationLineModel): BankReconciliationLine {
  return new BankReconciliationLine(
    row.id,
    row.uuid,
    row.tenantId,
    row.reconciliationId,
    row.lineType as unknown as BankReconciliationLineType,
    row.referenceUuid,
    row.description,
    row.amount.toFixed(),
    row.isCleared,
    row.journalEntryUuid,
    row.createdAt,
    row.updatedAt,
    row.createdBy,
    row.updatedBy,
    row.deletedAt,
  );
}

function toReconciliationDomain(
  row: BankReconciliationModel & { lines: BankReconciliationLineModel[] },
): BankReconciliation {
  return new BankReconciliation(
    row.id,
    row.uuid,
    row.tenantId,
    row.companyUuid,
    row.bankAccountId,
    row.fiscalPeriodUuid,
    row.statementDate,
    row.statementEndingBalance.toFixed(),
    row.systemBalance.toFixed(),
    row.adjustedSystemBalance.toFixed(),
    row.timingDifferenceTotal.toFixed(),
    row.differenceAmount.toFixed(),
    row.status as unknown as BankReconciliationStatus,
    row.preparedByUserUuid,
    row.approvedByUserUuid,
    row.matchedAt,
    row.completedAt,
    row.notes,
    row.lines.map(toReconciliationLineDomain),
    row.createdAt,
    row.updatedAt,
    row.createdBy,
    row.updatedBy,
    row.deletedAt,
  );
}

function toChequeDomain(row: ChequeModel): Cheque {
  return new Cheque(
    row.id,
    row.uuid,
    row.tenantId,
    row.companyUuid,
    row.bankAccountId,
    row.receiptId,
    row.paymentId,
    row.chequeNumber,
    row.direction as unknown as ChequeDirection,
    row.issueDate,
    row.expectedClearDate,
    row.amount.toFixed(),
    row.status as unknown as ChequeStatus,
    row.clearedAt,
    row.bouncedAt,
    row.cancelledAt,
    row.reversalJournalEntryUuid,
    row.reason,
    row.notes,
    row.createdAt,
    row.updatedAt,
    row.createdBy,
    row.updatedBy,
    row.deletedAt,
  );
}

export class PrismaBankingRepository implements IBankingRepository {
  private client(tx?: RepositoryTransaction): PrismaTransactionClient | typeof prisma {
    return (tx as PrismaTransactionClient | undefined) ?? prisma;
  }

  async createBankAccount(
    tenantId: bigint,
    props: CreateBankAccountProps,
    tx?: RepositoryTransaction,
  ): Promise<BankAccount> {
    const row = await this.client(tx).bankAccount.create({
      data: {
        uuid: randomUUID(),
        tenantId,
        companyUuid: props.companyUuid,
        accountUuid: props.accountUuid,
        currencyUuid: props.currencyUuid,
        accountName: props.accountName,
        bankName: props.bankName,
        accountType: props.accountType as unknown as PrismaBankAccountType,
        accountNumber: props.accountNumber,
        routingCode: props.routingCode ?? null,
        branchName: props.branchName ?? null,
        notes: props.notes ?? null,
        createdBy: props.createdBy ?? null,
      },
    });
    return toBankAccountDomain(row);
  }

  async updateBankAccount(
    tenantId: bigint,
    uuid: string,
    props: UpdateBankAccountProps,
    tx?: RepositoryTransaction,
  ): Promise<BankAccount> {
    const client = this.client(tx);
    const { count } = await client.bankAccount.updateMany({
      where: { tenantId, uuid, deletedAt: null },
      data: {
        accountName: props.accountName,
        bankName: props.bankName,
        accountType: props.accountType as unknown as PrismaBankAccountType | undefined,
        accountNumber: props.accountNumber,
        routingCode: props.routingCode,
        branchName: props.branchName,
        notes: props.notes,
        status: props.status as unknown as PrismaBankAccountStatus | undefined,
        deactivatedAt: props.deactivatedAt,
        updatedBy: props.updatedBy ?? undefined,
      },
    });
    if (count === 0) {
      throw new BankAccountNotFoundError(uuid);
    }
    const row = await client.bankAccount.findFirst({ where: { tenantId, uuid } });
    return toBankAccountDomain(row as BankAccountModel);
  }

  async findBankAccountByUuid(tenantId: bigint, uuid: string): Promise<BankAccount | null> {
    const row = await prisma.bankAccount.findFirst({ where: { tenantId, uuid, deletedAt: null } });
    return row ? toBankAccountDomain(row) : null;
  }

  async findBankAccountById(tenantId: bigint, id: bigint): Promise<BankAccount | null> {
    const row = await prisma.bankAccount.findFirst({ where: { tenantId, id, deletedAt: null } });
    return row ? toBankAccountDomain(row) : null;
  }

  async findBankAccountByGlAccountUuid(tenantId: bigint, accountUuid: string): Promise<BankAccount | null> {
    const row = await prisma.bankAccount.findFirst({ where: { tenantId, accountUuid, deletedAt: null } });
    return row ? toBankAccountDomain(row) : null;
  }

  async findBankAccountByName(
    tenantId: bigint,
    companyUuid: string,
    accountName: string,
  ): Promise<BankAccount | null> {
    const row = await prisma.bankAccount.findFirst({
      where: { tenantId, companyUuid, accountName, deletedAt: null },
    });
    return row ? toBankAccountDomain(row) : null;
  }

  async listBankAccountsByCompany(
    tenantId: bigint,
    companyUuid: string,
    status?: BankAccountStatus,
  ): Promise<BankAccount[]> {
    const rows = await prisma.bankAccount.findMany({
      where: {
        tenantId,
        companyUuid,
        ...(status ? { status: status as unknown as PrismaBankAccountStatus } : {}),
        deletedAt: null,
      },
      orderBy: [{ accountName: "asc" }],
    });
    return rows.map(toBankAccountDomain);
  }

  // Receipts (Ch.62, ADR-025) — tenant-scoped persistence only.

  async createReceipt(
    tenantId: bigint,
    props: CreateReceiptProps,
    allocations: CreateReceiptAllocationProps[],
    tx?: RepositoryTransaction,
  ): Promise<Receipt> {
    const row = await this.client(tx).receipt.create({
      data: {
        uuid: randomUUID(),
        tenantId,
        companyUuid: props.companyUuid,
        bankAccountId: props.bankAccountId,
        receiptNumber: props.receiptNumber,
        receiptDate: props.receiptDate,
        currencyUuid: props.currencyUuid,
        sourceType: props.sourceType as unknown as PrismaReceiptSourceType,
        customerUuid: props.customerUuid ?? null,
        counterAccountUuid: props.counterAccountUuid,
        collectionUuid: props.collectionUuid ?? null,
        paymentMethod: props.paymentMethod as unknown as PrismaReceiptPaymentMethod,
        amount: props.amount,
        referenceNumber: props.referenceNumber ?? null,
        notes: props.notes ?? null,
        createdBy: props.createdBy ?? null,
        allocations: {
          create: allocations.map((alloc) => ({
            uuid: randomUUID(),
            tenantId,
            invoiceUuid: alloc.invoiceUuid,
            allocatedAmount: alloc.allocatedAmount,
            createdBy: alloc.createdBy ?? null,
          })),
        },
      },
      include: { allocations: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return toReceiptDomain(row);
  }

  async updateReceipt(
    tenantId: bigint,
    uuid: string,
    props: UpdateReceiptProps,
    tx?: RepositoryTransaction,
  ): Promise<Receipt> {
    const client = this.client(tx);
    const { count } = await client.receipt.updateMany({
      where: { tenantId, uuid, deletedAt: null },
      data: {
        status: props.status as unknown as PrismaReceiptStatus | undefined,
        journalEntryUuid: props.journalEntryUuid,
        postedAt: props.postedAt,
        updatedBy: props.updatedBy ?? undefined,
      },
    });
    if (count === 0) {
      throw new ReceiptNotFoundError(uuid);
    }
    const row = await client.receipt.findFirst({
      where: { tenantId, uuid },
      include: { allocations: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return toReceiptDomain(row as ReceiptModel & { allocations: ReceiptAllocationModel[] });
  }

  async findReceiptByUuid(tenantId: bigint, uuid: string): Promise<Receipt | null> {
    const row = await prisma.receipt.findFirst({
      where: { tenantId, uuid, deletedAt: null },
      include: { allocations: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return row ? toReceiptDomain(row) : null;
  }

  async findReceiptById(tenantId: bigint, id: bigint): Promise<Receipt | null> {
    const row = await prisma.receipt.findFirst({
      where: { tenantId, id, deletedAt: null },
      include: { allocations: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return row ? toReceiptDomain(row) : null;
  }

  async findReceiptByNumber(tenantId: bigint, companyUuid: string, receiptNumber: string): Promise<Receipt | null> {
    const row = await prisma.receipt.findFirst({
      where: { tenantId, companyUuid, receiptNumber, deletedAt: null },
      include: { allocations: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return row ? toReceiptDomain(row) : null;
  }

  async listReceiptsByCompany(tenantId: bigint, companyUuid: string): Promise<Receipt[]> {
    const rows = await prisma.receipt.findMany({
      where: { tenantId, companyUuid, deletedAt: null },
      include: { allocations: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
      orderBy: [{ receiptDate: "desc" }, { receiptNumber: "asc" }],
    });
    return rows.map(toReceiptDomain);
  }

  // Payments (Ch.63, ADR-026) — tenant-scoped persistence only.

  async createPayment(
    tenantId: bigint,
    props: CreatePaymentProps,
    allocations: CreatePaymentAllocationProps[],
    tx?: RepositoryTransaction,
  ): Promise<Payment> {
    const row = await this.client(tx).payment.create({
      data: {
        uuid: randomUUID(),
        tenantId,
        companyUuid: props.companyUuid,
        bankAccountId: props.bankAccountId,
        paymentNumber: props.paymentNumber,
        paymentDate: props.paymentDate,
        currencyUuid: props.currencyUuid,
        recipientType: props.recipientType as unknown as PrismaPaymentRecipientType,
        vendorUuid: props.vendorUuid ?? null,
        employeeUuid: props.employeeUuid ?? null,
        counterAccountUuid: props.counterAccountUuid,
        paymentMethod: props.paymentMethod as unknown as PrismaReceiptPaymentMethod,
        amount: props.amount,
        allowOverdraft: props.allowOverdraft,
        requiresApproval: props.requiresApproval,
        initiatorUserUuid: props.initiatorUserUuid,
        referenceNumber: props.referenceNumber ?? null,
        notes: props.notes ?? null,
        createdBy: props.createdBy ?? null,
        allocations: {
          create: allocations.map((alloc) => ({
            uuid: randomUUID(),
            tenantId,
            purchaseInvoiceUuid: alloc.purchaseInvoiceUuid,
            allocatedAmount: alloc.allocatedAmount,
            createdBy: alloc.createdBy ?? null,
          })),
        },
      },
      include: { allocations: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return toPaymentDomain(row);
  }

  async updatePayment(
    tenantId: bigint,
    uuid: string,
    props: UpdatePaymentProps,
    tx?: RepositoryTransaction,
  ): Promise<Payment> {
    const client = this.client(tx);
    const { count } = await client.payment.updateMany({
      where: { tenantId, uuid, deletedAt: null },
      data: {
        status: props.status as unknown as PrismaPaymentStatus | undefined,
        approverUserUuid: props.approverUserUuid,
        rejectionReason: props.rejectionReason,
        journalEntryUuid: props.journalEntryUuid,
        submittedAt: props.submittedAt,
        decidedAt: props.decidedAt,
        postedAt: props.postedAt,
        updatedBy: props.updatedBy ?? undefined,
      },
    });
    if (count === 0) {
      throw new PaymentNotFoundError(uuid);
    }
    const row = await client.payment.findFirst({
      where: { tenantId, uuid },
      include: { allocations: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return toPaymentDomain(row as PaymentModel & { allocations: PaymentAllocationModel[] });
  }

  async findPaymentByUuid(tenantId: bigint, uuid: string): Promise<Payment | null> {
    const row = await prisma.payment.findFirst({
      where: { tenantId, uuid, deletedAt: null },
      include: { allocations: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return row ? toPaymentDomain(row) : null;
  }

  async findPaymentById(tenantId: bigint, id: bigint): Promise<Payment | null> {
    const row = await prisma.payment.findFirst({
      where: { tenantId, id, deletedAt: null },
      include: { allocations: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return row ? toPaymentDomain(row) : null;
  }

  async findPaymentByNumber(tenantId: bigint, companyUuid: string, paymentNumber: string): Promise<Payment | null> {
    const row = await prisma.payment.findFirst({
      where: { tenantId, companyUuid, paymentNumber, deletedAt: null },
      include: { allocations: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return row ? toPaymentDomain(row) : null;
  }

  async listPaymentsByCompany(tenantId: bigint, companyUuid: string): Promise<Payment[]> {
    const rows = await prisma.payment.findMany({
      where: { tenantId, companyUuid, deletedAt: null },
      include: { allocations: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
      orderBy: [{ paymentDate: "desc" }, { paymentNumber: "asc" }],
    });
    return rows.map(toPaymentDomain);
  }

  // Bank Reconciliation (Ch.64, ADR-027) — tenant-scoped persistence only.

  async createReconciliation(
    tenantId: bigint,
    props: CreateBankReconciliationProps,
    tx?: RepositoryTransaction,
  ): Promise<BankReconciliation> {
    const row = await this.client(tx).bankReconciliation.create({
      data: {
        uuid: randomUUID(),
        tenantId,
        companyUuid: props.companyUuid,
        bankAccountId: props.bankAccountId,
        fiscalPeriodUuid: props.fiscalPeriodUuid ?? null,
        statementDate: props.statementDate,
        statementEndingBalance: props.statementEndingBalance,
        systemBalance: props.systemBalance,
        adjustedSystemBalance: props.adjustedSystemBalance,
        timingDifferenceTotal: props.timingDifferenceTotal,
        differenceAmount: props.differenceAmount,
        preparedByUserUuid: props.preparedByUserUuid,
        notes: props.notes ?? null,
        createdBy: props.createdBy ?? null,
      },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return toReconciliationDomain(row);
  }

  async updateReconciliation(
    tenantId: bigint,
    uuid: string,
    props: UpdateBankReconciliationProps,
    lines?: CreateBankReconciliationLineProps[],
    tx?: RepositoryTransaction,
  ): Promise<BankReconciliation> {
    const client = this.client(tx);
    const { count } = await client.bankReconciliation.updateMany({
      where: { tenantId, uuid, deletedAt: null },
      data: {
        status: props.status as unknown as PrismaBankReconciliationStatus | undefined,
        systemBalance: props.systemBalance,
        adjustedSystemBalance: props.adjustedSystemBalance,
        timingDifferenceTotal: props.timingDifferenceTotal,
        differenceAmount: props.differenceAmount,
        approvedByUserUuid: props.approvedByUserUuid,
        matchedAt: props.matchedAt,
        completedAt: props.completedAt,
        notes: props.notes,
        updatedBy: props.updatedBy ?? undefined,
      },
    });
    if (count === 0) {
      throw new BankReconciliationNotFoundError(uuid);
    }

    const existing = await client.bankReconciliation.findFirst({ where: { tenantId, uuid } });
    const rec = existing as BankReconciliationModel;

    if (lines !== undefined) {
      await client.bankReconciliationLine.updateMany({
        where: { tenantId, reconciliationId: rec.id, deletedAt: null },
        data: { deletedAt: new Date() },
      });
      if (lines.length > 0) {
        await client.bankReconciliationLine.createMany({
          data: lines.map((line) => ({
            uuid: randomUUID(),
            tenantId,
            reconciliationId: rec.id,
            lineType: line.lineType as unknown as PrismaBankReconciliationLineType,
            referenceUuid: line.referenceUuid ?? null,
            description: line.description,
            amount: line.amount,
            isCleared: line.isCleared ?? false,
            journalEntryUuid: line.journalEntryUuid ?? null,
            createdBy: line.createdBy ?? null,
          })),
        });
      }
    }

    const row = await client.bankReconciliation.findFirst({
      where: { tenantId, uuid },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return toReconciliationDomain(row as BankReconciliationModel & { lines: BankReconciliationLineModel[] });
  }

  async setReconciliationLineJournalEntry(
    tenantId: bigint,
    lineUuid: string,
    journalEntryUuid: string,
    tx?: RepositoryTransaction,
  ): Promise<void> {
    await this.client(tx).bankReconciliationLine.updateMany({
      where: { tenantId, uuid: lineUuid, deletedAt: null },
      data: { journalEntryUuid },
    });
  }

  async findReconciliationByUuid(tenantId: bigint, uuid: string): Promise<BankReconciliation | null> {
    const row = await prisma.bankReconciliation.findFirst({
      where: { tenantId, uuid, deletedAt: null },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return row ? toReconciliationDomain(row) : null;
  }

  async listReconciliationsByCompany(tenantId: bigint, companyUuid: string): Promise<BankReconciliation[]> {
    const rows = await prisma.bankReconciliation.findMany({
      where: { tenantId, companyUuid, deletedAt: null },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
      orderBy: [{ statementDate: "desc" }],
    });
    return rows.map(toReconciliationDomain);
  }

  async markReceiptReconciled(
    tenantId: bigint,
    receiptUuid: string,
    reconciledAt: Date,
    tx?: RepositoryTransaction,
  ): Promise<void> {
    await this.client(tx).receipt.updateMany({
      where: { tenantId, uuid: receiptUuid, deletedAt: null },
      data: { reconciledAt },
    });
  }

  async markPaymentReconciled(
    tenantId: bigint,
    paymentUuid: string,
    reconciledAt: Date,
    tx?: RepositoryTransaction,
  ): Promise<void> {
    await this.client(tx).payment.updateMany({
      where: { tenantId, uuid: paymentUuid, deletedAt: null },
      data: { reconciledAt },
    });
  }

  // Cheques (Ch.65, ADR-028) — tenant-scoped persistence only.

  async createCheque(tenantId: bigint, props: CreateChequeProps, tx?: RepositoryTransaction): Promise<Cheque> {
    const row = await this.client(tx).cheque.create({
      data: {
        uuid: randomUUID(),
        tenantId,
        companyUuid: props.companyUuid,
        bankAccountId: props.bankAccountId,
        receiptId: props.receiptId ?? null,
        paymentId: props.paymentId ?? null,
        chequeNumber: props.chequeNumber,
        direction: props.direction as unknown as PrismaChequeDirection,
        issueDate: props.issueDate,
        expectedClearDate: props.expectedClearDate ?? null,
        amount: props.amount,
        notes: props.notes ?? null,
        createdBy: props.createdBy ?? null,
      },
    });
    return toChequeDomain(row);
  }

  async updateCheque(
    tenantId: bigint,
    uuid: string,
    props: UpdateChequeProps,
    tx?: RepositoryTransaction,
  ): Promise<Cheque> {
    const client = this.client(tx);
    const { count } = await client.cheque.updateMany({
      where: { tenantId, uuid, deletedAt: null },
      data: {
        status: props.status as unknown as PrismaChequeStatus | undefined,
        clearedAt: props.clearedAt,
        bouncedAt: props.bouncedAt,
        cancelledAt: props.cancelledAt,
        reversalJournalEntryUuid: props.reversalJournalEntryUuid,
        reason: props.reason,
        updatedBy: props.updatedBy ?? undefined,
      },
    });
    if (count === 0) {
      throw new ChequeNotFoundError(uuid);
    }
    const row = await client.cheque.findFirst({ where: { tenantId, uuid } });
    return toChequeDomain(row as ChequeModel);
  }

  async findChequeByUuid(tenantId: bigint, uuid: string): Promise<Cheque | null> {
    const row = await prisma.cheque.findFirst({ where: { tenantId, uuid, deletedAt: null } });
    return row ? toChequeDomain(row) : null;
  }

  async findChequeByNumber(tenantId: bigint, bankAccountId: bigint, chequeNumber: string): Promise<Cheque | null> {
    const row = await prisma.cheque.findFirst({
      where: { tenantId, bankAccountId, chequeNumber, deletedAt: null },
    });
    return row ? toChequeDomain(row) : null;
  }

  async findChequeByReceiptId(tenantId: bigint, receiptId: bigint): Promise<Cheque | null> {
    const row = await prisma.cheque.findFirst({ where: { tenantId, receiptId, deletedAt: null } });
    return row ? toChequeDomain(row) : null;
  }

  async findChequeByPaymentId(tenantId: bigint, paymentId: bigint): Promise<Cheque | null> {
    const row = await prisma.cheque.findFirst({ where: { tenantId, paymentId, deletedAt: null } });
    return row ? toChequeDomain(row) : null;
  }

  async listChequesByCompany(tenantId: bigint, companyUuid: string): Promise<Cheque[]> {
    const rows = await prisma.cheque.findMany({
      where: { tenantId, companyUuid, deletedAt: null },
      orderBy: [{ issueDate: "desc" }, { chequeNumber: "asc" }],
    });
    return rows.map(toChequeDomain);
  }
}
