import { randomUUID } from "crypto";
import { prisma } from "../../../database/client";
import {
  AccountingExtError,
  FinancialClosingStatus,
  VoucherStatus,
} from "../domain/accounting-ext.types";

export class AccountingExtRepository {
  // Ch.22 Voucher Types
  async listVoucherTypes(tenantId: bigint, companyUuid: string) {
    return prisma.voucherType.findMany({ where: { tenantId, companyUuid }, orderBy: { code: "asc" } });
  }
  async createVoucherType(tenantId: bigint, data: { companyUuid: string; code: string; name: string; prefix: string; description?: string | null }) {
    return prisma.voucherType.create({ data: { uuid: randomUUID(), tenantId, ...data } });
  }

  // Ch.23 Posting Rules
  async listPostingRules(tenantId: bigint, companyUuid: string) {
    return prisma.postingRule.findMany({
      where: { tenantId, companyUuid },
      include: { voucherType: { select: { uuid: true, code: true, name: true } } },
      orderBy: { createdAt: "desc" },
    });
  }
  async createPostingRule(tenantId: bigint, data: { companyUuid: string; voucherTypeUuid: string; name: string; debitAccountUuid: string; creditAccountUuid: string; description?: string | null }) {
    const vt = await prisma.voucherType.findFirst({ where: { tenantId, uuid: data.voucherTypeUuid } });
    if (!vt) throw new AccountingExtError(404, "ACC_EXT_VOUCHER_TYPE_NOT_FOUND", `Voucher type '${data.voucherTypeUuid}' not found.`);
    return prisma.postingRule.create({
      data: {
        uuid: randomUUID(),
        tenantId,
        companyUuid: data.companyUuid,
        voucherTypeId: vt.id,
        name: data.name,
        debitAccountUuid: data.debitAccountUuid,
        creditAccountUuid: data.creditAccountUuid,
        description: data.description ?? null,
      },
      include: { voucherType: { select: { uuid: true, code: true, name: true } } },
    });
  }

  // Ch.21 Vouchers
  async listVouchers(tenantId: bigint, companyUuid: string) {
    return prisma.voucher.findMany({
      where: { tenantId, companyUuid },
      include: { voucherType: { select: { uuid: true, code: true, name: true } } },
      orderBy: { voucherDate: "desc" },
    });
  }
  async createVoucher(tenantId: bigint, data: { companyUuid: string; voucherTypeUuid: string; voucherNumber: string; voucherDate: Date; currencyUuid: string; foreignAmount: string; exchangeRate: string; baseAmount: string; costCenterUuid?: string | null; narration?: string | null }) {
    const vt = await prisma.voucherType.findFirst({ where: { tenantId, uuid: data.voucherTypeUuid } });
    if (!vt) throw new AccountingExtError(404, "ACC_EXT_VOUCHER_TYPE_NOT_FOUND", `Voucher type '${data.voucherTypeUuid}' not found.`);
    return prisma.voucher.create({
      data: {
        uuid: randomUUID(),
        tenantId,
        companyUuid: data.companyUuid,
        voucherTypeId: vt.id,
        voucherNumber: data.voucherNumber,
        voucherDate: data.voucherDate,
        currencyUuid: data.currencyUuid,
        foreignAmount: data.foreignAmount,
        exchangeRate: data.exchangeRate,
        baseAmount: data.baseAmount,
        costCenterUuid: data.costCenterUuid ?? null,
        narration: data.narration ?? null,
        status: VoucherStatus.Draft,
      },
      include: { voucherType: { select: { uuid: true, code: true, name: true } } },
    });
  }
  async postVoucher(tenantId: bigint, voucherUuid: string, journalEntryUuid?: string) {
    const v = await prisma.voucher.findFirst({ where: { tenantId, uuid: voucherUuid }, include: { voucherType: true } });
    if (!v) throw new AccountingExtError(404, "ACC_EXT_VOUCHER_NOT_FOUND", `Voucher '${voucherUuid}' not found.`);
    if (v.status !== VoucherStatus.Draft) throw new AccountingExtError(409, "ACC_EXT_INVALID_STATUS", "Only DRAFT vouchers can be posted (VCH-002).");
    return prisma.voucher.update({
      where: { id: v.id },
      data: { status: VoucherStatus.Posted, postedAt: new Date(), journalEntryUuid: journalEntryUuid ?? null },
      include: { voucherType: { select: { uuid: true, code: true, name: true } } },
    });
  }
  async cancelVoucher(tenantId: bigint, voucherUuid: string, reversalJournalEntryUuid?: string) {
    const v = await prisma.voucher.findFirst({ where: { tenantId, uuid: voucherUuid }, include: { voucherType: true } });
    if (!v) throw new AccountingExtError(404, "ACC_EXT_VOUCHER_NOT_FOUND", `Voucher '${voucherUuid}' not found.`);
    if (v.status !== VoucherStatus.Posted) throw new AccountingExtError(409, "ACC_EXT_INVALID_STATUS", "Only POSTED vouchers can be cancelled via reversal (VCH-003).");
    return prisma.voucher.update({
      where: { id: v.id },
      data: { status: VoucherStatus.Cancelled, cancelledAt: new Date(), reversalJournalEntryUuid: reversalJournalEntryUuid ?? null },
      include: { voucherType: { select: { uuid: true, code: true, name: true } } },
    });
  }

  // Ch.27 Cash Flow (derived live from posted Ledger Entries)
  async getCashFlowSummary(tenantId: bigint, companyUuid: string) {
    const entries = await prisma.ledgerEntry.findMany({
      where: { tenantId, companyUuid },
      include: { account: { select: { accountType: true, name: true, accountGroup: { select: { name: true } } } } },
    });
    let operating = 0;
    let investing = 0;
    let financing = 0;
    for (const e of entries) {
      const net = Number(e.creditAmount) - Number(e.debitAmount);
      const groupName = e.account.accountGroup.name.toLowerCase();
      if (e.account.accountType === "REVENUE" || e.account.accountType === "EXPENSE") {
        operating += net;
      } else if (groupName.includes("fixed") || groupName.includes("non-current asset") || groupName.includes("invest")) {
        investing += net;
      } else if (e.account.accountType === "EQUITY" || groupName.includes("long-term") || groupName.includes("loan") || groupName.includes("debt")) {
        financing += net;
      } else {
        operating += net;
      }
    }
    return {
      companyUuid,
      operatingCashFlow: operating.toFixed(4),
      investingCashFlow: investing.toFixed(4),
      financingCashFlow: financing.toFixed(4),
      netCashChange: (operating + investing + financing).toFixed(4),
      generatedAt: new Date().toISOString(),
    };
  }

  // Ch.28 Cost Centers
  async listCostCenters(tenantId: bigint, companyUuid: string) {
    return prisma.costCenter.findMany({
      where: { tenantId, companyUuid },
      include: { parentCostCenter: { select: { uuid: true } } },
      orderBy: { code: "asc" },
    });
  }
  async createCostCenter(tenantId: bigint, data: { companyUuid: string; code: string; name: string; parentCostCenterUuid?: string | null; requiresForExpenses?: boolean }) {
    let parentId: bigint | null = null;
    if (data.parentCostCenterUuid) {
      const parent = await prisma.costCenter.findFirst({ where: { tenantId, uuid: data.parentCostCenterUuid } });
      if (!parent) throw new AccountingExtError(404, "ACC_EXT_COST_CENTER_NOT_FOUND", "Parent Cost Center not found.");
      parentId = parent.id;
    }
    return prisma.costCenter.create({
      data: {
        uuid: randomUUID(),
        tenantId,
        companyUuid: data.companyUuid,
        code: data.code,
        name: data.name,
        parentCostCenterId: parentId,
        requiresForExpenses: data.requiresForExpenses ?? false,
      },
      include: { parentCostCenter: { select: { uuid: true } } },
    });
  }

  // Ch.29 Budgets
  async listBudgets(tenantId: bigint, companyUuid: string) {
    return prisma.budget.findMany({
      where: { tenantId, companyUuid },
      include: { lines: { include: { costCenter: { select: { uuid: true, code: true } } } } },
      orderBy: { createdAt: "desc" },
    });
  }
  async createBudget(tenantId: bigint, data: { companyUuid: string; financialYearUuid: string; name: string; currencyUuid: string; lines: Array<{ accountUuid: string; costCenterUuid?: string | null; budgetedAmount: string }> }) {
    const total = data.lines.reduce((sum, l) => sum + Number(l.budgetedAmount), 0).toFixed(4);
    return prisma.$transaction(async (tx) => {
      const budget = await tx.budget.create({
        data: {
          uuid: randomUUID(),
          tenantId,
          companyUuid: data.companyUuid,
          financialYearUuid: data.financialYearUuid,
          name: data.name,
          currencyUuid: data.currencyUuid,
          totalBudgeted: total,
        },
      });
      for (const l of data.lines) {
        let ccId: bigint | null = null;
        if (l.costCenterUuid) {
          const cc = await tx.costCenter.findFirst({ where: { tenantId, uuid: l.costCenterUuid } });
          if (cc) ccId = cc.id;
        }
        await tx.budgetLine.create({
          data: { uuid: randomUUID(), tenantId, budgetId: budget.id, accountUuid: l.accountUuid, costCenterId: ccId, budgetedAmount: l.budgetedAmount },
        });
      }
      return tx.budget.findUniqueOrThrow({
        where: { id: budget.id },
        include: { lines: { include: { costCenter: { select: { uuid: true, code: true } } } } },
      });
    });
  }

  // Ch.30 Multi Currency Revaluations
  async listCurrencyRevaluations(tenantId: bigint, companyUuid: string) {
    return prisma.currencyRevaluation.findMany({
      where: { tenantId, companyUuid },
      orderBy: { asOfDate: "desc" },
    });
  }
  async createCurrencyRevaluation(tenantId: bigint, data: { companyUuid: string; fromCurrencyUuid: string; toCurrencyUuid: string; asOfDate: Date; foreignAmount: string; originalRate: string; revaluationRate: string; isRealized?: boolean; notes?: string | null }) {
    const fxGainLoss = (Number(data.foreignAmount) * (Number(data.revaluationRate) - Number(data.originalRate))).toFixed(4);
    return prisma.currencyRevaluation.create({
      data: {
        uuid: randomUUID(),
        tenantId,
        companyUuid: data.companyUuid,
        fromCurrencyUuid: data.fromCurrencyUuid,
        toCurrencyUuid: data.toCurrencyUuid,
        asOfDate: data.asOfDate,
        foreignAmount: data.foreignAmount,
        originalRate: data.originalRate,
        revaluationRate: data.revaluationRate,
        fxGainLossAmount: fxGainLoss,
        isRealized: data.isRealized ?? false,
        notes: data.notes ?? null,
      },
    });
  }

  // Ch.32 Financial Closings
  async listFinancialClosings(tenantId: bigint, companyUuid: string) {
    return prisma.financialClosing.findMany({ where: { tenantId, companyUuid }, orderBy: { createdAt: "desc" } });
  }
  async upsertFinancialClosing(tenantId: bigint, userUuid: string, data: { companyUuid: string; fiscalPeriodUuid: string; trialBalanceOk: boolean; fxRevaluedOk: boolean; bankReconciledOk: boolean; closePeriod?: boolean; notes?: string | null }) {
    const allOk = data.trialBalanceOk && data.fxRevaluedOk && data.bankReconciledOk;
    if (data.closePeriod && !allOk) {
      throw new AccountingExtError(422, "ACC_EXT_CLOSING_INCOMPLETE", "All closing checklist items (Trial Balance, FX Revaluation, Bank Reconciliation) must pass before closing (Ch.32).");
    }
    const status = data.closePeriod ? FinancialClosingStatus.Closed : allOk ? FinancialClosingStatus.InProgress : FinancialClosingStatus.Open;
    return prisma.financialClosing.upsert({
      where: { tenantId_companyUuid_fiscalPeriodUuid: { tenantId, companyUuid: data.companyUuid, fiscalPeriodUuid: data.fiscalPeriodUuid } },
      create: {
        uuid: randomUUID(),
        tenantId,
        companyUuid: data.companyUuid,
        fiscalPeriodUuid: data.fiscalPeriodUuid,
        status,
        trialBalanceOk: data.trialBalanceOk,
        fxRevaluedOk: data.fxRevaluedOk,
        bankReconciledOk: data.bankReconciledOk,
        closedByUserUuid: data.closePeriod ? userUuid : null,
        closedAt: data.closePeriod ? new Date() : null,
        notes: data.notes ?? null,
      },
      update: {
        status,
        trialBalanceOk: data.trialBalanceOk,
        fxRevaluedOk: data.fxRevaluedOk,
        bankReconciledOk: data.bankReconciledOk,
        closedByUserUuid: data.closePeriod ? userUuid : null,
        closedAt: data.closePeriod ? new Date() : null,
        notes: data.notes ?? null,
      },
    });
  }
}
