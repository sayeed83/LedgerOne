import type { IAccountingJournalPostingContract } from "../../accounting/module.manifest";
import type { IAuthorizationPermissionCheckContract } from "../../authorization/module.manifest";
import { PayrollRun } from "../domain/entities/payroll-run.entity";
import { CreatePayslipProps, Payslip } from "../domain/entities/payslip.entity";
import { AttendanceStatus } from "../domain/enums/attendance-status.enum";
import { EmployeeStatus } from "../domain/enums/employee-status.enum";
import { PayrollRunStatus } from "../domain/enums/payroll-run-status.enum";
import {
  EmployeeNotFoundError,
  InvalidPayrollRunStatusTransitionError,
  PayrollRunNotFinalizedError,
  PayrollRunNotFoundError,
  PayrollRunNumberExistsError,
  PayrollRunPostingFailedError,
  PayrollRunSelfApprovalError,
  PayrollRunValidationError,
  PayslipNotFoundError,
} from "../domain/errors/payroll.errors";
import { IPayrollRepository } from "../domain/interfaces/payroll-repository.interface";
import { ITransactionRunner } from "../domain/interfaces/transaction-runner.interface";
import { PAYROLL_RUN_PERMISSIONS, requirePayrollRunPermission } from "./payroll-run-authorization";

const MONEY_SCALE = 4;
const RATE_SCALE = 4;

export interface PayrollRunServiceDeps {
  repository: IPayrollRepository;
  transactionRunner: ITransactionRunner;
  authorizationPermissionCheck: IAuthorizationPermissionCheckContract;
  accountingJournalPosting: IAccountingJournalPostingContract;
}

function scaled(value: string, scale: number): bigint {
  const [whole, fraction = ""] = value.split(".");
  return BigInt(`${whole}${fraction.padEnd(scale, "0").slice(0, scale)}`);
}

function divRoundHalfUp(numerator: bigint, denominator: bigint): bigint {
  const quotient = numerator / denominator;
  const remainder = numerator % denominator;
  return remainder * 2n >= denominator ? quotient + 1n : quotient;
}

function formatMoney(value: bigint): string {
  const str = value.toString().padStart(MONEY_SCALE + 1, "0");
  return `${str.slice(0, -MONEY_SCALE)}.${str.slice(-MONEY_SCALE)}`;
}

function countInclusiveDays(start: Date, end: Date): number {
  const startUtc = Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate());
  const endUtc = Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), end.getUTCDate());
  return Math.floor((endUtc - startUtc) / 86_400_000) + 1;
}

function normalizeOptional(value: string | null | undefined): string | null {
  if (value === undefined || value === null) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export async function createPayrollRun(
  input: {
    tenantId: bigint;
    userUuid: string;
    companyUuid: string;
    runNumber: string;
    currencyUuid: string;
    periodStart: Date;
    periodEnd: Date;
    postingDate: Date;
    isOffCycle?: boolean;
    notes?: string | null;
    createdBy?: bigint | null;
  },
  deps: PayrollRunServiceDeps,
): Promise<PayrollRun> {
  await requirePayrollRunPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PAYROLL_RUN_PERMISSIONS.runCreate,
  );

  const runNumber = input.runNumber.trim();
  if (!runNumber) {
    throw new PayrollRunValidationError("runNumber is required.");
  }
  if (input.periodEnd.getTime() < input.periodStart.getTime()) {
    throw new PayrollRunValidationError("periodEnd cannot be earlier than periodStart.");
  }
  const existing = await deps.repository.findPayrollRunByNumber(input.tenantId, input.companyUuid, runNumber);
  if (existing) {
    throw new PayrollRunNumberExistsError(input.companyUuid, runNumber);
  }

  return deps.repository.createPayrollRun(input.tenantId, {
    companyUuid: input.companyUuid,
    runNumber,
    currencyUuid: input.currencyUuid,
    periodStart: input.periodStart,
    periodEnd: input.periodEnd,
    postingDate: input.postingDate,
    isOffCycle: input.isOffCycle ?? false,
    initiatedByUserUuid: input.userUuid,
    notes: normalizeOptional(input.notes),
    createdBy: input.createdBy ?? null,
  });
}

export async function getPayrollRun(
  input: { tenantId: bigint; userUuid: string; payrollRunUuid: string },
  deps: PayrollRunServiceDeps,
): Promise<PayrollRun> {
  await requirePayrollRunPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PAYROLL_RUN_PERMISSIONS.runView,
  );
  const run = await deps.repository.findPayrollRunByUuid(input.tenantId, input.payrollRunUuid);
  if (!run) throw new PayrollRunNotFoundError(input.payrollRunUuid);
  return run;
}

export async function listPayrollRunsByCompany(
  input: { tenantId: bigint; userUuid: string; companyUuid: string; status?: PayrollRunStatus },
  deps: PayrollRunServiceDeps,
): Promise<PayrollRun[]> {
  await requirePayrollRunPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PAYROLL_RUN_PERMISSIONS.runView,
  );
  return deps.repository.listPayrollRunsByCompany(input.tenantId, input.companyUuid, input.status);
}

/**
 * Calculates itemized Payslips (`SAL-002`, `PSL-001`, Example 80.11) for all
 * Active/On-Leave Employees with an effective Salary Structure on `periodEnd`.
 */
export async function calculatePayrollRun(
  input: { tenantId: bigint; userUuid: string; payrollRunUuid: string; updatedBy?: bigint | null },
  deps: PayrollRunServiceDeps,
): Promise<PayrollRun> {
  await requirePayrollRunPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PAYROLL_RUN_PERMISSIONS.runCreate,
  );

  const run = await deps.repository.findPayrollRunByUuid(input.tenantId, input.payrollRunUuid);
  if (!run) throw new PayrollRunNotFoundError(input.payrollRunUuid);
  if (run.status !== PayrollRunStatus.Initiated && run.status !== PayrollRunStatus.Calculated) {
    throw new InvalidPayrollRunStatusTransitionError(run.status, PayrollRunStatus.Calculated);
  }

  const allEmployees = await deps.repository.listEmployeesByCompany(input.tenantId, run.companyUuid);
  const eligible = allEmployees.filter(
    (e) => e.status === EmployeeStatus.Active || e.status === EmployeeStatus.OnLeave,
  );
  const periodDays = BigInt(Math.max(1, countInclusiveDays(run.periodStart, run.periodEnd)));

  const draftPayslips: CreatePayslipProps[] = [];
  let totalGrossScaled = 0n;
  let totalDeductionsScaled = 0n;
  let totalNetScaled = 0n;

  for (const emp of eligible) {
    const structure = await deps.repository.findEffectiveSalaryStructure(input.tenantId, emp.id, run.periodEnd);
    if (!structure) {
      continue;
    }

    const baseScaled = scaled(structure.baseSalary, MONEY_SCALE);
    const allowancesScaled = scaled(structure.allowancesTotal, MONEY_SCALE);
    const grossScaled = baseScaled + allowancesScaled;

    const attendances = await deps.repository.listAttendancesByCompany(input.tenantId, run.companyUuid, {
      employeeId: emp.id,
      fromDate: run.periodStart,
      toDate: run.periodEnd,
    });
    const unpaidDays = BigInt(
      attendances.filter((a) => a.status === AttendanceStatus.OnLeaveUnpaid).length,
    );
    const unpaidDeductionScaled =
      unpaidDays > 0n ? divRoundHalfUp(baseScaled * unpaidDays, periodDays) : 0n;

    const taxRateScaled = scaled(structure.incomeTaxRate, RATE_SCALE);
    const insuranceRateScaled = scaled(structure.insuranceRate, RATE_SCALE);
    const incomeTaxScaled = divRoundHalfUp(grossScaled * taxRateScaled, 100n * 10n ** BigInt(RATE_SCALE));
    const insuranceScaled = divRoundHalfUp(grossScaled * insuranceRateScaled, 100n * 10n ** BigInt(RATE_SCALE));
    const otherDedScaled = scaled(structure.otherDeductionsTotal, MONEY_SCALE);

    const empTotalDedScaled = incomeTaxScaled + insuranceScaled + otherDedScaled + unpaidDeductionScaled;
    const empNetScaled = grossScaled - empTotalDedScaled;
    if (empNetScaled < 0n) {
      throw new PayrollRunValidationError(
        `Net pay for Employee '${emp.employeeCode}' would be negative after deductions.`,
      );
    }

    totalGrossScaled += grossScaled;
    totalDeductionsScaled += empTotalDedScaled;
    totalNetScaled += empNetScaled;

    draftPayslips.push({
      companyUuid: run.companyUuid,
      payrollRunId: run.id,
      employeeId: emp.id,
      periodStart: run.periodStart,
      periodEnd: run.periodEnd,
      currencyUuid: run.currencyUuid,
      basePay: formatMoney(baseScaled),
      allowancesAmount: formatMoney(allowancesScaled),
      grossPay: formatMoney(grossScaled),
      incomeTaxAmount: formatMoney(incomeTaxScaled),
      insuranceAmount: formatMoney(insuranceScaled),
      otherDeductionsAmount: formatMoney(otherDedScaled),
      unpaidLeaveDeduction: formatMoney(unpaidDeductionScaled),
      totalDeductions: formatMoney(empTotalDedScaled),
      netPay: formatMoney(empNetScaled),
      createdBy: input.updatedBy ?? null,
    });
  }

  if (draftPayslips.length === 0) {
    throw new PayrollRunValidationError(
      "No Active/On-Leave Employees have an effective Salary Structure for this pay period (EMP-002, SAL-002).",
    );
  }

  return deps.transactionRunner.run(async (tx) => {
    await deps.repository.replaceRunPayslips(input.tenantId, run.id, draftPayslips, tx);
    return deps.repository.updatePayrollRun(
      input.tenantId,
      run.uuid,
      {
        status: PayrollRunStatus.Calculated,
        totalGrossPay: formatMoney(totalGrossScaled),
        totalDeductions: formatMoney(totalDeductionsScaled),
        totalNetPay: formatMoney(totalNetScaled),
        updatedBy: input.updatedBy ?? null,
      },
      tx,
    );
  });
}

export async function reviewPayrollRun(
  input: { tenantId: bigint; userUuid: string; payrollRunUuid: string; updatedBy?: bigint | null },
  deps: PayrollRunServiceDeps,
): Promise<PayrollRun> {
  await requirePayrollRunPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PAYROLL_RUN_PERMISSIONS.runCreate,
  );
  const run = await deps.repository.findPayrollRunByUuid(input.tenantId, input.payrollRunUuid);
  if (!run) throw new PayrollRunNotFoundError(input.payrollRunUuid);
  if (run.status !== PayrollRunStatus.Calculated) {
    throw new InvalidPayrollRunStatusTransitionError(run.status, PayrollRunStatus.Reviewed);
  }
  return deps.repository.updatePayrollRun(input.tenantId, run.uuid, {
    status: PayrollRunStatus.Reviewed,
    updatedBy: input.updatedBy ?? null,
  });
}

/**
 * Approves a Reviewed Payroll Run (`PAY-101` finalization gate, `APR-002` self-approval prevention).
 */
export async function approvePayrollRun(
  input: { tenantId: bigint; userUuid: string; payrollRunUuid: string; updatedBy?: bigint | null },
  deps: PayrollRunServiceDeps,
): Promise<PayrollRun> {
  await requirePayrollRunPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PAYROLL_RUN_PERMISSIONS.runApprove,
  );
  const run = await deps.repository.findPayrollRunByUuid(input.tenantId, input.payrollRunUuid);
  if (!run) throw new PayrollRunNotFoundError(input.payrollRunUuid);
  if (run.status !== PayrollRunStatus.Reviewed) {
    throw new InvalidPayrollRunStatusTransitionError(run.status, PayrollRunStatus.Approved);
  }
  if (input.userUuid === run.initiatedByUserUuid) {
    throw new PayrollRunSelfApprovalError(run.uuid);
  }

  const unlockedCount = await deps.repository.countUnlockedAttendancesInPeriod(
    input.tenantId,
    run.companyUuid,
    run.periodStart,
    run.periodEnd,
  );
  if (unlockedCount > 0) {
    throw new PayrollRunNotFinalizedError(
      `Cannot approve Payroll run: ${unlockedCount} unlocked Attendance record(s) remain in the period (PAY-101).`,
    );
  }

  const pendingLeaves = await deps.repository.countPendingLeavesInPeriod(
    input.tenantId,
    run.companyUuid,
    run.periodStart,
    run.periodEnd,
  );
  if (pendingLeaves > 0) {
    throw new PayrollRunNotFinalizedError(
      `Cannot approve Payroll run: ${pendingLeaves} pending Leave request(s) remain in the period (PAY-101).`,
    );
  }

  return deps.repository.updatePayrollRun(input.tenantId, run.uuid, {
    status: PayrollRunStatus.Approved,
    approvedByUserUuid: input.userUuid,
    approvedAt: new Date(),
    updatedBy: input.updatedBy ?? null,
  });
}

/**
 * Posts an Approved Payroll Run (`PAY-103`, `PSL-002`):
 * - Debit Salary Expense (`totalGrossPay`)
 * - Credit Statutory Payables (`totalDeductions`, if > 0)
 * - Credit Payroll/Salaries Payable (`totalNetPay`)
 * - Marks all generated Payslips as issued.
 */
export async function postPayrollRun(
  input: {
    tenantId: bigint;
    userUuid: string;
    payrollRunUuid: string;
    salaryExpenseAccountUuid: string;
    payrollPayableAccountUuid: string;
    statutoryPayableAccountUuid?: string | null;
    updatedBy?: bigint | null;
  },
  deps: PayrollRunServiceDeps,
): Promise<PayrollRun> {
  await requirePayrollRunPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PAYROLL_RUN_PERMISSIONS.runPost,
  );
  const run = await deps.repository.findPayrollRunByUuid(input.tenantId, input.payrollRunUuid);
  if (!run) throw new PayrollRunNotFoundError(input.payrollRunUuid);
  if (run.status !== PayrollRunStatus.Approved) {
    throw new InvalidPayrollRunStatusTransitionError(run.status, PayrollRunStatus.Posted);
  }

  const deductionsScaled = scaled(run.totalDeductions, MONEY_SCALE);
  const lines = [
    { accountUuid: input.salaryExpenseAccountUuid, debitAmount: run.totalGrossPay, creditAmount: "0" },
    { accountUuid: input.payrollPayableAccountUuid, debitAmount: "0", creditAmount: run.totalNetPay },
  ];
  if (deductionsScaled > 0n) {
    if (!input.statutoryPayableAccountUuid) {
      throw new PayrollRunPostingFailedError(
        "statutoryPayableAccountUuid is required when totalDeductions is greater than zero.",
      );
    }
    lines.push({
      accountUuid: input.statutoryPayableAccountUuid,
      debitAmount: "0",
      creditAmount: run.totalDeductions,
    });
  }

  const posting = await deps.accountingJournalPosting.createAndPostJournalEntry({
    tenantId: input.tenantId,
    companyUuid: run.companyUuid,
    postingDate: run.postingDate,
    narration: `Payroll Run ${run.runNumber}`,
    lines,
    createdBy: input.updatedBy ?? null,
  });
  if (!posting.ok) {
    throw new PayrollRunPostingFailedError(posting.reason);
  }

  return deps.transactionRunner.run(async (tx) => {
    await deps.repository.markRunPayslipsIssued(input.tenantId, run.id, new Date(), tx);
    return deps.repository.updatePayrollRun(
      input.tenantId,
      run.uuid,
      {
        status: PayrollRunStatus.Posted,
        journalEntryUuid: posting.journalEntryUuid,
        updatedBy: input.updatedBy ?? null,
      },
      tx,
    );
  });
}

/** Marks a Posted Payroll Run as Disbursed (`PAY-104`). */
export async function disbursePayrollRun(
  input: { tenantId: bigint; userUuid: string; payrollRunUuid: string; updatedBy?: bigint | null },
  deps: PayrollRunServiceDeps,
): Promise<PayrollRun> {
  await requirePayrollRunPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PAYROLL_RUN_PERMISSIONS.runPost,
  );
  const run = await deps.repository.findPayrollRunByUuid(input.tenantId, input.payrollRunUuid);
  if (!run) throw new PayrollRunNotFoundError(input.payrollRunUuid);
  if (run.status !== PayrollRunStatus.Posted) {
    throw new InvalidPayrollRunStatusTransitionError(run.status, PayrollRunStatus.Disbursed);
  }
  return deps.repository.updatePayrollRun(input.tenantId, run.uuid, {
    status: PayrollRunStatus.Disbursed,
    disbursedAt: new Date(),
    updatedBy: input.updatedBy ?? null,
  });
}

export async function getPayslip(
  input: { tenantId: bigint; userUuid: string; payslipUuid: string },
  deps: PayrollRunServiceDeps,
): Promise<Payslip> {
  await requirePayrollRunPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PAYROLL_RUN_PERMISSIONS.payslipView,
  );
  const payslip = await deps.repository.findPayslipByUuid(input.tenantId, input.payslipUuid);
  if (!payslip) throw new PayslipNotFoundError(input.payslipUuid);
  return payslip;
}

export async function listPayslipsByCompany(
  input: {
    tenantId: bigint;
    userUuid: string;
    companyUuid: string;
    payrollRunUuid?: string;
    employeeUuid?: string;
  },
  deps: PayrollRunServiceDeps,
): Promise<Payslip[]> {
  await requirePayrollRunPermission(
    deps.authorizationPermissionCheck,
    input.tenantId,
    input.userUuid,
    PAYROLL_RUN_PERMISSIONS.payslipView,
  );

  let payrollRunId: bigint | undefined;
  let employeeId: bigint | undefined;
  if (input.payrollRunUuid) {
    const run = await deps.repository.findPayrollRunByUuid(input.tenantId, input.payrollRunUuid);
    if (!run) throw new PayrollRunNotFoundError(input.payrollRunUuid);
    payrollRunId = run.id;
  }
  if (input.employeeUuid) {
    const emp = await deps.repository.findEmployeeByUuid(input.tenantId, input.employeeUuid);
    if (!emp) throw new EmployeeNotFoundError(input.employeeUuid);
    employeeId = emp.id;
  }
  return deps.repository.listPayslipsByCompany(input.tenantId, input.companyUuid, payrollRunId, employeeId);
}
