import {
  approvePayrollRun,
  calculatePayrollRun,
  createPayrollRun,
  disbursePayrollRun,
  getPayslip,
  listPayrollRunsByCompany,
  postPayrollRun,
  reviewPayrollRun,
} from "./payroll-run.service";
import { createSalaryStructure } from "./salary.service";
import { EmployeeStatus } from "../domain/enums/employee-status.enum";
import { PayrollRunStatus } from "../domain/enums/payroll-run-status.enum";
import {
  InvalidPayrollRunStatusTransitionError,
  PayrollRunNotFinalizedError,
  PayrollRunSelfApprovalError,
  PayslipNotFoundError,
  PermissionDeniedError,
  SalaryOverlapError,
} from "../domain/errors/payroll.errors";
import {
  ACTOR_USER_UUID,
  APPROVER_USER_UUID,
  buildEmployee,
  buildPayrollRun,
  buildPayslip,
  buildSalaryStructure,
  COMPANY_UUID,
  createPayrollDeps,
  CURRENCY_UUID,
  EMPLOYEE_UUID,
  JE_UUID,
  PAYROLL_RUN_UUID,
} from "./test-support/fixtures";

const TENANT_ID = 1n;
const EXP_ACC = "00000000-0000-0000-0000-000000000501";
const PAY_ACC = "00000000-0000-0000-0000-000000000502";
const STAT_ACC = "00000000-0000-0000-0000-000000000503";

describe("Salary, Payroll Run & Payslip services (Ch.78–80, Example 80.11, ADR-039)", () => {
  it("prevents overlapping Salary Structure versions (SAL-001)", async () => {
    const deps = createPayrollDeps();
    deps.repository.findEmployeeByUuid.mockResolvedValue(buildEmployee({ status: EmployeeStatus.Active }));
    deps.repository.findOverlappingSalaryStructure.mockResolvedValue(buildSalaryStructure());

    await expect(
      createSalaryStructure(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          employeeUuid: EMPLOYEE_UUID,
          currencyUuid: CURRENCY_UUID,
          baseSalary: "6000",
          effectiveFrom: new Date("2027-07-01T00:00:00.000Z"),
        },
        deps,
      ),
    ).rejects.toThrow(SalaryOverlapError);

    deps.repository.findOverlappingSalaryStructure.mockResolvedValue(null);
    deps.repository.createSalaryStructure.mockResolvedValue(buildSalaryStructure());
    const created = await createSalaryStructure(
      {
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        employeeUuid: EMPLOYEE_UUID,
        currencyUuid: CURRENCY_UUID,
        baseSalary: "5500",
        allowancesTotal: "500",
        incomeTaxRate: "15",
        insuranceRate: "5",
        effectiveFrom: new Date("2027-01-01T00:00:00.000Z"),
      },
      deps,
    );
    expect(created.baseSalary).toBe("5500.0000");
  });

  it("calculates Example 80.11 Payslip ($5,500 + $500 = $6,000; tax $900, ins $300 -> net $4,800) and posts balanced GL entry", async () => {
    const deps = createPayrollDeps();
    deps.repository.findPayrollRunByNumber.mockResolvedValue(null);
    deps.repository.createPayrollRun.mockResolvedValue(buildPayrollRun());
    const initiated = await createPayrollRun(
      {
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        companyUuid: COMPANY_UUID,
        runNumber: "PR-2027-03",
        currencyUuid: CURRENCY_UUID,
        periodStart: new Date("2027-03-01T00:00:00.000Z"),
        periodEnd: new Date("2027-03-31T00:00:00.000Z"),
        postingDate: new Date("2027-03-31T00:00:00.000Z"),
      },
      deps,
    );
    expect(initiated.status).toBe(PayrollRunStatus.Initiated);

    deps.repository.findPayrollRunByUuid.mockResolvedValue(initiated);
    deps.repository.listEmployeesByCompany.mockResolvedValue([buildEmployee({ status: EmployeeStatus.Active })]);
    deps.repository.findEffectiveSalaryStructure.mockResolvedValue(buildSalaryStructure());
    deps.repository.listAttendancesByCompany.mockResolvedValue([]);
    deps.repository.replaceRunPayslips.mockResolvedValue([buildPayslip()]);
    deps.repository.updatePayrollRun.mockImplementation(async (_t, _u, props) =>
      buildPayrollRun({
        status: props.status ?? PayrollRunStatus.Calculated,
        totalGrossPay: props.totalGrossPay ?? "6000.0000",
        totalDeductions: props.totalDeductions ?? "1200.0000",
        totalNetPay: props.totalNetPay ?? "4800.0000",
        journalEntryUuid: props.journalEntryUuid ?? null,
      }),
    );

    const calculated = await calculatePayrollRun(
      { tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, payrollRunUuid: PAYROLL_RUN_UUID },
      deps,
    );
    expect(calculated.totalGrossPay).toBe("6000.0000");
    expect(calculated.totalDeductions).toBe("1200.0000");
    expect(calculated.totalNetPay).toBe("4800.0000");
    expect(deps.repository.replaceRunPayslips).toHaveBeenCalledWith(
      TENANT_ID,
      initiated.id,
      [
        expect.objectContaining({
          basePay: "5500.0000",
          allowancesAmount: "500.0000",
          grossPay: "6000.0000",
          incomeTaxAmount: "900.0000",
          insuranceAmount: "300.0000",
          totalDeductions: "1200.0000",
          netPay: "4800.0000",
        }),
      ],
      "fake-tx",
    );

    deps.repository.findPayrollRunByUuid.mockResolvedValue(calculated);
    const reviewed = await reviewPayrollRun(
      { tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, payrollRunUuid: PAYROLL_RUN_UUID },
      deps,
    );
    expect(reviewed.status).toBe(PayrollRunStatus.Reviewed);

    // Self-approval blocked (APR-002)
    deps.repository.findPayrollRunByUuid.mockResolvedValue(reviewed);
    await expect(
      approvePayrollRun({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, payrollRunUuid: PAYROLL_RUN_UUID }, deps),
    ).rejects.toThrow(PayrollRunSelfApprovalError);

    // Unlocked attendance blocked (PAY-101)
    deps.repository.countUnlockedAttendancesInPeriod.mockResolvedValue(3);
    await expect(
      approvePayrollRun({ tenantId: TENANT_ID, userUuid: APPROVER_USER_UUID, payrollRunUuid: PAYROLL_RUN_UUID }, deps),
    ).rejects.toThrow(PayrollRunNotFinalizedError);

    // Approve once time data finalized
    deps.repository.countUnlockedAttendancesInPeriod.mockResolvedValue(0);
    deps.repository.countPendingLeavesInPeriod.mockResolvedValue(0);
    const approved = await approvePayrollRun(
      { tenantId: TENANT_ID, userUuid: APPROVER_USER_UUID, payrollRunUuid: PAYROLL_RUN_UUID },
      deps,
    );
    expect(approved.status).toBe(PayrollRunStatus.Approved);

    // Post generates balanced GL entry and stamps Payslips issued
    deps.repository.findPayrollRunByUuid.mockResolvedValue(approved);
    const posted = await postPayrollRun(
      {
        tenantId: TENANT_ID,
        userUuid: APPROVER_USER_UUID,
        payrollRunUuid: PAYROLL_RUN_UUID,
        salaryExpenseAccountUuid: EXP_ACC,
        payrollPayableAccountUuid: PAY_ACC,
        statutoryPayableAccountUuid: STAT_ACC,
      },
      deps,
    );
    expect(posted.status).toBe(PayrollRunStatus.Posted);
    expect(posted.journalEntryUuid).toBe(JE_UUID);
    expect(deps.accountingJournalPosting.createAndPostJournalEntry).toHaveBeenCalledWith(
      expect.objectContaining({
        lines: [
          { accountUuid: EXP_ACC, debitAmount: "6000.0000", creditAmount: "0" },
          { accountUuid: PAY_ACC, debitAmount: "0", creditAmount: "4800.0000" },
          { accountUuid: STAT_ACC, debitAmount: "0", creditAmount: "1200.0000" },
        ],
      }),
    );
    expect(deps.repository.markRunPayslipsIssued).toHaveBeenCalled();

    // Disburse requires POSTED (PAY-104)
    deps.repository.findPayrollRunByUuid.mockResolvedValue(approved);
    await expect(
      disbursePayrollRun({ tenantId: TENANT_ID, userUuid: APPROVER_USER_UUID, payrollRunUuid: PAYROLL_RUN_UUID }, deps),
    ).rejects.toThrow(InvalidPayrollRunStatusTransitionError);

    deps.repository.findPayrollRunByUuid.mockResolvedValue(posted);
    const disbursed = await disbursePayrollRun(
      { tenantId: TENANT_ID, userUuid: APPROVER_USER_UUID, payrollRunUuid: PAYROLL_RUN_UUID },
      deps,
    );
    expect(disbursed.status).toBe(PayrollRunStatus.Disbursed);

    deps.repository.findPayslipByUuid.mockResolvedValue(null);
    await expect(
      getPayslip({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, payslipUuid: "missing" }, deps),
    ).rejects.toThrow(PayslipNotFoundError);

    const noPerm = createPayrollDeps([]);
    await expect(
      listPayrollRunsByCompany({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, companyUuid: COMPANY_UUID }, noPerm),
    ).rejects.toThrow(PermissionDeniedError);
  });
});
