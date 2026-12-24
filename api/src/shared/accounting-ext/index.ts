import { Request, Response, Router } from "express";
import { z } from "zod";
import { createAuthorizationPermissionCheckContract } from "../authorization/module.manifest";
import { createPermissionMiddleware } from "../../common/middleware/permission.middleware";
import { AccountingExtError } from "./domain/accounting-ext.types";
import { AccountingExtRepository } from "./repository/accounting-ext.repository";

export const ACCOUNTING_EXT_PERMISSIONS = {
  voucherManage: "accounting_ext.voucher.manage",
  costCenterManage: "accounting_ext.cost_center.manage",
  budgetManage: "accounting_ext.budget.manage",
  currencyRevalue: "accounting_ext.currency.revalue",
  closingManage: "accounting_ext.closing.manage",
  cashFlowView: "accounting_ext.cash_flow.view",
} as const;

function wrap(handler: (req: Request, res: Response) => Promise<void>) {
  return async (req: Request, res: Response) => {
    try {
      if (!req.user?.userUuid || req.tenantId === undefined) {
        res.status(401).json({ error: { code: "AUTH_UNAUTHORIZED", message: "Authentication required." } });
        return;
      }
      await handler(req, res);
    } catch (e) {
      if (e instanceof AccountingExtError) {
        res.status(e.status).json({ error: { code: e.code, message: e.message } });
        return;
      }
      console.error("Unhandled AccountingExt error:", e);
      res.status(500).json({ error: { code: "INTERNAL_SERVER_ERROR", message: "Unexpected error." } });
    }
  };
}

const companyQ = z.object({ companyUuid: z.string().uuid() });

export function createAccountingExtRouter(
  repo = new AccountingExtRepository(),
  checker = createAuthorizationPermissionCheckContract(),
): Router {
  const r = Router();

  // Ch.22 Voucher Types
  r.get("/voucher-types", createPermissionMiddleware(ACCOUNTING_EXT_PERMISSIONS.voucherManage, checker), wrap(async (req, res) => {
    const q = companyQ.safeParse(req.query);
    if (!q.success) { res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "companyUuid required." } }); return; }
    const items = await repo.listVoucherTypes(req.tenantId!, q.data.companyUuid);
    res.json({ data: items.map((i) => ({ uuid: i.uuid, companyUuid: i.companyUuid, code: i.code, name: i.name, prefix: i.prefix, description: i.description, isActive: i.isActive })) });
  }));
  r.post("/voucher-types", createPermissionMiddleware(ACCOUNTING_EXT_PERMISSIONS.voucherManage, checker), wrap(async (req, res) => {
    const b = z.object({ companyUuid: z.string().uuid(), code: z.string().min(1).max(30), name: z.string().min(1).max(120), prefix: z.string().min(1).max(16), description: z.string().max(255).nullable().optional() }).safeParse(req.body);
    if (!b.success) { res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "Invalid request.", details: b.error.issues } }); return; }
    const i = await repo.createVoucherType(req.tenantId!, { ...b.data, code: b.data.code.toUpperCase() });
    res.status(201).json({ data: { uuid: i.uuid, companyUuid: i.companyUuid, code: i.code, name: i.name, prefix: i.prefix, description: i.description, isActive: i.isActive } });
  }));

  // Ch.23 Posting Rules
  r.get("/posting-rules", createPermissionMiddleware(ACCOUNTING_EXT_PERMISSIONS.voucherManage, checker), wrap(async (req, res) => {
    const q = companyQ.safeParse(req.query);
    if (!q.success) { res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "companyUuid required." } }); return; }
    const items = await repo.listPostingRules(req.tenantId!, q.data.companyUuid);
    res.json({ data: items.map((i) => ({ uuid: i.uuid, companyUuid: i.companyUuid, voucherTypeUuid: i.voucherType.uuid, voucherTypeName: i.voucherType.name, name: i.name, debitAccountUuid: i.debitAccountUuid, creditAccountUuid: i.creditAccountUuid, description: i.description, isActive: i.isActive })) });
  }));
  r.post("/posting-rules", createPermissionMiddleware(ACCOUNTING_EXT_PERMISSIONS.voucherManage, checker), wrap(async (req, res) => {
    const b = z.object({ companyUuid: z.string().uuid(), voucherTypeUuid: z.string().uuid(), name: z.string().min(1).max(120), debitAccountUuid: z.string().uuid(), creditAccountUuid: z.string().uuid(), description: z.string().max(255).nullable().optional() }).safeParse(req.body);
    if (!b.success) { res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "Invalid request.", details: b.error.issues } }); return; }
    const i = await repo.createPostingRule(req.tenantId!, b.data);
    res.status(201).json({ data: { uuid: i.uuid, companyUuid: i.companyUuid, voucherTypeUuid: i.voucherType.uuid, voucherTypeName: i.voucherType.name, name: i.name, debitAccountUuid: i.debitAccountUuid, creditAccountUuid: i.creditAccountUuid, description: i.description, isActive: i.isActive } });
  }));

  // Ch.21 Vouchers
  r.get("/vouchers", createPermissionMiddleware(ACCOUNTING_EXT_PERMISSIONS.voucherManage, checker), wrap(async (req, res) => {
    const q = companyQ.safeParse(req.query);
    if (!q.success) { res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "companyUuid required." } }); return; }
    const items = await repo.listVouchers(req.tenantId!, q.data.companyUuid);
    res.json({ data: items.map((i) => ({ uuid: i.uuid, companyUuid: i.companyUuid, voucherTypeUuid: i.voucherType.uuid, voucherTypeName: i.voucherType.name, voucherNumber: i.voucherNumber, voucherDate: i.voucherDate.toISOString(), currencyUuid: i.currencyUuid, foreignAmount: i.foreignAmount.toFixed(4), exchangeRate: i.exchangeRate.toFixed(10), baseAmount: i.baseAmount.toFixed(4), costCenterUuid: i.costCenterUuid, narration: i.narration, status: i.status, journalEntryUuid: i.journalEntryUuid, reversalJournalEntryUuid: i.reversalJournalEntryUuid })) });
  }));
  r.post("/vouchers", createPermissionMiddleware(ACCOUNTING_EXT_PERMISSIONS.voucherManage, checker), wrap(async (req, res) => {
    const b = z.object({ companyUuid: z.string().uuid(), voucherTypeUuid: z.string().uuid(), voucherNumber: z.string().min(1).max(50), voucherDate: z.string().datetime(), currencyUuid: z.string().uuid(), foreignAmount: z.string().regex(/^\d+(\.\d{1,4})?$/), exchangeRate: z.string().regex(/^\d+(\.\d{1,10})?$/).default("1"), costCenterUuid: z.string().uuid().nullable().optional(), narration: z.string().max(500).nullable().optional() }).safeParse(req.body);
    if (!b.success) { res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "Invalid request.", details: b.error.issues } }); return; }
    const baseAmount = (Number(b.data.foreignAmount) * Number(b.data.exchangeRate)).toFixed(4);
    const i = await repo.createVoucher(req.tenantId!, { ...b.data, voucherDate: new Date(b.data.voucherDate), baseAmount });
    res.status(201).json({ data: { uuid: i.uuid, voucherNumber: i.voucherNumber, status: i.status, baseAmount: i.baseAmount.toFixed(4) } });
  }));
  r.post("/vouchers/:voucherUuid/post", createPermissionMiddleware(ACCOUNTING_EXT_PERMISSIONS.voucherManage, checker), wrap(async (req, res) => {
    const i = await repo.postVoucher(req.tenantId!, req.params.voucherUuid!);
    res.json({ data: { uuid: i.uuid, status: i.status } });
  }));
  r.post("/vouchers/:voucherUuid/cancel", createPermissionMiddleware(ACCOUNTING_EXT_PERMISSIONS.voucherManage, checker), wrap(async (req, res) => {
    const i = await repo.cancelVoucher(req.tenantId!, req.params.voucherUuid!);
    res.json({ data: { uuid: i.uuid, status: i.status } });
  }));

  // Ch.27 Cash Flow
  r.get("/cash-flow", createPermissionMiddleware(ACCOUNTING_EXT_PERMISSIONS.cashFlowView, checker), wrap(async (req, res) => {
    const q = companyQ.safeParse(req.query);
    if (!q.success) { res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "companyUuid required." } }); return; }
    res.json({ data: await repo.getCashFlowSummary(req.tenantId!, q.data.companyUuid) });
  }));

  // Ch.28 Cost Centers
  r.get("/cost-centers", createPermissionMiddleware(ACCOUNTING_EXT_PERMISSIONS.costCenterManage, checker), wrap(async (req, res) => {
    const q = companyQ.safeParse(req.query);
    if (!q.success) { res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "companyUuid required." } }); return; }
    const items = await repo.listCostCenters(req.tenantId!, q.data.companyUuid);
    res.json({ data: items.map((i) => ({ uuid: i.uuid, companyUuid: i.companyUuid, code: i.code, name: i.name, parentCostCenterUuid: i.parentCostCenter?.uuid ?? null, requiresForExpenses: i.requiresForExpenses, isActive: i.isActive })) });
  }));
  r.post("/cost-centers", createPermissionMiddleware(ACCOUNTING_EXT_PERMISSIONS.costCenterManage, checker), wrap(async (req, res) => {
    const b = z.object({ companyUuid: z.string().uuid(), code: z.string().min(1).max(32), name: z.string().min(1).max(120), parentCostCenterUuid: z.string().uuid().nullable().optional(), requiresForExpenses: z.boolean().optional() }).safeParse(req.body);
    if (!b.success) { res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "Invalid request.", details: b.error.issues } }); return; }
    const i = await repo.createCostCenter(req.tenantId!, { ...b.data, code: b.data.code.toUpperCase() });
    res.status(201).json({ data: { uuid: i.uuid, code: i.code, name: i.name, requiresForExpenses: i.requiresForExpenses, isActive: i.isActive } });
  }));

  // Ch.29 Budgets
  r.get("/budgets", createPermissionMiddleware(ACCOUNTING_EXT_PERMISSIONS.budgetManage, checker), wrap(async (req, res) => {
    const q = companyQ.safeParse(req.query);
    if (!q.success) { res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "companyUuid required." } }); return; }
    const items = await repo.listBudgets(req.tenantId!, q.data.companyUuid);
    res.json({ data: items.map((i) => ({ uuid: i.uuid, companyUuid: i.companyUuid, financialYearUuid: i.financialYearUuid, name: i.name, currencyUuid: i.currencyUuid, totalBudgeted: i.totalBudgeted.toFixed(4), isActive: i.isActive, lines: i.lines.map((l) => ({ uuid: l.uuid, accountUuid: l.accountUuid, costCenterUuid: l.costCenter?.uuid ?? null, budgetedAmount: l.budgetedAmount.toFixed(4) })) })) });
  }));
  r.post("/budgets", createPermissionMiddleware(ACCOUNTING_EXT_PERMISSIONS.budgetManage, checker), wrap(async (req, res) => {
    const b = z.object({ companyUuid: z.string().uuid(), financialYearUuid: z.string().uuid(), name: z.string().min(1).max(120), currencyUuid: z.string().uuid(), lines: z.array(z.object({ accountUuid: z.string().uuid(), costCenterUuid: z.string().uuid().nullable().optional(), budgetedAmount: z.string().regex(/^\d+(\.\d{1,4})?$/) })).min(1) }).safeParse(req.body);
    if (!b.success) { res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "Invalid request.", details: b.error.issues } }); return; }
    const i = await repo.createBudget(req.tenantId!, b.data);
    res.status(201).json({ data: { uuid: i.uuid, name: i.name, totalBudgeted: i.totalBudgeted.toFixed(4) } });
  }));

  // Ch.30 Multi Currency Revaluations
  r.get("/currency-revaluations", createPermissionMiddleware(ACCOUNTING_EXT_PERMISSIONS.currencyRevalue, checker), wrap(async (req, res) => {
    const q = companyQ.safeParse(req.query);
    if (!q.success) { res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "companyUuid required." } }); return; }
    const items = await repo.listCurrencyRevaluations(req.tenantId!, q.data.companyUuid);
    res.json({ data: items.map((i) => ({ uuid: i.uuid, companyUuid: i.companyUuid, fromCurrencyUuid: i.fromCurrencyUuid, toCurrencyUuid: i.toCurrencyUuid, asOfDate: i.asOfDate.toISOString(), foreignAmount: i.foreignAmount.toFixed(4), originalRate: i.originalRate.toFixed(10), revaluationRate: i.revaluationRate.toFixed(10), fxGainLossAmount: i.fxGainLossAmount.toFixed(4), isRealized: i.isRealized, notes: i.notes })) });
  }));
  r.post("/currency-revaluations", createPermissionMiddleware(ACCOUNTING_EXT_PERMISSIONS.currencyRevalue, checker), wrap(async (req, res) => {
    const b = z.object({ companyUuid: z.string().uuid(), fromCurrencyUuid: z.string().uuid(), toCurrencyUuid: z.string().uuid(), asOfDate: z.string().datetime(), foreignAmount: z.string().regex(/^\d+(\.\d{1,4})?$/), originalRate: z.string().regex(/^\d+(\.\d{1,10})?$/), revaluationRate: z.string().regex(/^\d+(\.\d{1,10})?$/), isRealized: z.boolean().optional(), notes: z.string().max(255).nullable().optional() }).safeParse(req.body);
    if (!b.success) { res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "Invalid request.", details: b.error.issues } }); return; }
    const i = await repo.createCurrencyRevaluation(req.tenantId!, { ...b.data, asOfDate: new Date(b.data.asOfDate) });
    res.status(201).json({ data: { uuid: i.uuid, fxGainLossAmount: i.fxGainLossAmount.toFixed(4), isRealized: i.isRealized } });
  }));

  // Ch.32 Financial Closings
  r.get("/closings", createPermissionMiddleware(ACCOUNTING_EXT_PERMISSIONS.closingManage, checker), wrap(async (req, res) => {
    const q = companyQ.safeParse(req.query);
    if (!q.success) { res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "companyUuid required." } }); return; }
    const items = await repo.listFinancialClosings(req.tenantId!, q.data.companyUuid);
    res.json({ data: items.map((i) => ({ uuid: i.uuid, companyUuid: i.companyUuid, fiscalPeriodUuid: i.fiscalPeriodUuid, status: i.status, trialBalanceOk: i.trialBalanceOk, fxRevaluedOk: i.fxRevaluedOk, bankReconciledOk: i.bankReconciledOk, closedByUserUuid: i.closedByUserUuid, closedAt: i.closedAt?.toISOString() ?? null, notes: i.notes })) });
  }));
  r.put("/closings", createPermissionMiddleware(ACCOUNTING_EXT_PERMISSIONS.closingManage, checker), wrap(async (req, res) => {
    const b = z.object({ companyUuid: z.string().uuid(), fiscalPeriodUuid: z.string().uuid(), trialBalanceOk: z.boolean(), fxRevaluedOk: z.boolean(), bankReconciledOk: z.boolean(), closePeriod: z.boolean().optional(), notes: z.string().max(500).nullable().optional() }).safeParse(req.body);
    if (!b.success) { res.status(422).json({ error: { code: "VALIDATION_ERROR", message: "Invalid request.", details: b.error.issues } }); return; }
    const i = await repo.upsertFinancialClosing(req.tenantId!, req.user!.userUuid, b.data);
    res.json({ data: { uuid: i.uuid, fiscalPeriodUuid: i.fiscalPeriodUuid, status: i.status, closedAt: i.closedAt?.toISOString() ?? null } });
  }));

  return r;
}
