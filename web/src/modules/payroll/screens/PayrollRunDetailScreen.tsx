"use client";

import { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  AccountStatus,
  PayrollRunStatus,
  type AccountResponseDto,
} from "@ledgerone/shared-types";
import {
  Alert,
  BookOpenIcon,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Drawer,
  ErrorAlert,
  LoadingButton,
  Select,
  Skeleton,
} from "@ledgerone/ui";
import * as accountingService from "@/services/accounting.service";
import type { ApiError } from "@/services/api-client";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useEmployeesByCompany } from "../hooks/use-employees";
import {
  useApprovePayrollRun,
  useCalculatePayrollRun,
  useDisbursePayrollRun,
  usePayrollRun,
  usePayslipsByCompany,
  usePostPayrollRun,
  useReviewPayrollRun,
} from "../hooks/use-payroll-runs";
import { getPayrollErrorMessage } from "../utils/payroll-error-messages";

export function PayrollRunDetailScreen() {
  const router = useRouter();
  const params = useParams<{ payrollRunUuid: string }>();
  const payrollRunUuid = params.payrollRunUuid;

  const runQuery = usePayrollRun(payrollRunUuid);
  const companyUuid = runQuery.data?.companyUuid ?? "";

  const payslipsQuery = usePayslipsByCompany(companyUuid || null, payrollRunUuid);
  const employeesQuery = useEmployeesByCompany(companyUuid || null);
  const accountsQuery = useQuery<AccountResponseDto[], ApiError>({
    queryKey: ["accounting", "accounts", "for-payroll-post", companyUuid],
    queryFn: () => accountingService.listAccounts({ companyUuid, status: AccountStatus.Active }),
    enabled: Boolean(companyUuid),
  });

  const calcRun = useCalculatePayrollRun(companyUuid, payrollRunUuid);
  const reviewRun = useReviewPayrollRun(companyUuid, payrollRunUuid);
  const approveRun = useApprovePayrollRun(companyUuid, payrollRunUuid);
  const postRun = usePostPayrollRun(companyUuid, payrollRunUuid);
  const disburseRun = useDisbursePayrollRun(companyUuid, payrollRunUuid);

  const [isPostOpen, setIsPostOpen] = useState(false);
  const [salaryExpenseAccountUuid, setSalaryExpenseAccountUuid] = useState("");
  const [payrollPayableAccountUuid, setPayrollPayableAccountUuid] = useState("");
  const [statutoryPayableAccountUuid, setStatutoryPayableAccountUuid] = useState("");

  const employeeByUuid = useMemo(
    () => new Map((employeesQuery.data ?? []).map((e) => [e.uuid, e])),
    [employeesQuery.data],
  );
  const accountOptions = useMemo(
    () =>
      (accountsQuery.data ?? [])
        .filter((a) => a.isPostingAccount)
        .map((a) => ({ value: a.uuid, label: `${a.code} — ${a.name}` })),
    [accountsQuery.data],
  );

  const run = runQuery.data;
  const hasDeductions = run ? Number(run.totalDeductions) > 0 : false;
  const actionError = calcRun.error ?? reviewRun.error ?? approveRun.error ?? disburseRun.error;

  return (
    <div>
      <PageHeader
        title="Payroll Run"
        description="Calculation, finalization gate (PAY-101), GL posting (PAY-103), disbursement (PAY-104), and reconciled Payslips (PSL-002)."
        actions={
          <LoadingButton variant="ghost" size="sm" isLoading={false} onClick={() => router.push("/payroll-runs")}>
            Back to Payroll Runs
          </LoadingButton>
        }
      />

      {runQuery.isLoading && (
        <Card>
          <CardContent className="pt-6">
            <Skeleton variant="text" className="w-1/3" />
          </CardContent>
        </Card>
      )}

      {runQuery.isError && (
        <Alert
          variant="error"
          message={getPayrollErrorMessage(runQuery.error) ?? "Failed to load Payroll Run."}
        />
      )}

      {run && (
        <div className="flex flex-col gap-6">
          <ErrorAlert message={getPayrollErrorMessage(actionError)} />

          <Card>
            <CardHeader className="flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-500/15 text-primary-400">
                  <BookOpenIcon className="h-5 w-5" />
                </span>
                <CardTitle>{run.runNumber}</CardTitle>
                <StatusBadge status={run.status} />
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {(run.status === PayrollRunStatus.Initiated || run.status === PayrollRunStatus.Calculated) && (
                  <LoadingButton
                    size="sm"
                    isLoading={calcRun.isPending}
                    loadingLabel="Calculating…"
                    onClick={() => calcRun.mutate()}
                  >
                    {run.status === PayrollRunStatus.Initiated ? "Calculate" : "Recalculate"}
                  </LoadingButton>
                )}
                {run.status === PayrollRunStatus.Calculated && (
                  <LoadingButton
                    size="sm"
                    variant="secondary"
                    isLoading={reviewRun.isPending}
                    loadingLabel="Updating…"
                    onClick={() => reviewRun.mutate()}
                  >
                    Mark Reviewed
                  </LoadingButton>
                )}
                {run.status === PayrollRunStatus.Reviewed && (
                  <LoadingButton
                    size="sm"
                    isLoading={approveRun.isPending}
                    loadingLabel="Approving…"
                    onClick={() => approveRun.mutate()}
                  >
                    Approve Run
                  </LoadingButton>
                )}
                {run.status === PayrollRunStatus.Approved && (
                  <LoadingButton size="sm" isLoading={false} onClick={() => setIsPostOpen(true)}>
                    Post to GL
                  </LoadingButton>
                )}
                {run.status === PayrollRunStatus.Posted && (
                  <LoadingButton
                    size="sm"
                    isLoading={disburseRun.isPending}
                    loadingLabel="Disbursing…"
                    onClick={() => disburseRun.mutate()}
                  >
                    Mark Disbursed
                  </LoadingButton>
                )}
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 pt-4">
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Field label="Period" value={`${run.periodStart} to ${run.periodEnd}`} />
                <Field label="Posting Date" value={run.postingDate} />
                <Field label="Off-Cycle" value={run.isOffCycle ? "Yes" : "No"} />
                <Field label="Total Gross Pay" value={run.totalGrossPay} />
                <Field label="Total Deductions" value={run.totalDeductions} />
                <Field label="Total Net Pay" value={run.totalNetPay} />
                <Field label="Journal Entry (PAY-103)" value={run.journalEntryUuid ?? "Not posted yet"} />
              </dl>
              {run.notes && <Field label="Notes" value={run.notes} />}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Generated Payslips (Ch.80, PSL-001, PSL-002)</CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
              {(payslipsQuery.data ?? []).length === 0 ? (
                <p className="text-sm text-ink-muted light:text-light-ink-muted">
                  Run Calculate to generate itemized Payslips.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-surface-border light:border-light-surface-border text-xs uppercase tracking-wide text-ink-muted light:text-light-ink-muted">
                        <th className="py-2 pr-4">Employee</th>
                        <th className="py-2 pr-4">Base</th>
                        <th className="py-2 pr-4">Allowances</th>
                        <th className="py-2 pr-4">Gross</th>
                        <th className="py-2 pr-4">Tax</th>
                        <th className="py-2 pr-4">Ins.</th>
                        <th className="py-2 pr-4">Deductions</th>
                        <th className="py-2">Net Pay</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(payslipsQuery.data ?? []).map((slip) => {
                        const emp = slip.employeeUuid ? employeeByUuid.get(slip.employeeUuid) : undefined;
                        return (
                          <tr
                            key={slip.uuid}
                            onClick={() => router.push(`/payslips/${slip.uuid}`)}
                            className="cursor-pointer border-b border-surface-border/60 light:border-light-surface-border/60 last:border-b-0 hover:bg-surface-hover/50"
                          >
                            <td className="py-3 pr-4 font-medium">
                              {emp ? `${emp.employeeCode} — ${emp.fullName}` : slip.employeeUuid ?? "—"}
                            </td>
                            <td className="py-3 pr-4">{slip.basePay}</td>
                            <td className="py-3 pr-4">{slip.allowancesAmount}</td>
                            <td className="py-3 pr-4">{slip.grossPay}</td>
                            <td className="py-3 pr-4">{slip.incomeTaxAmount}</td>
                            <td className="py-3 pr-4">{slip.insuranceAmount}</td>
                            <td className="py-3 pr-4">{slip.totalDeductions}</td>
                            <td className="py-3 font-medium">{slip.netPay}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      <Drawer
        isOpen={isPostOpen}
        onClose={() => setIsPostOpen(false)}
        title="Post Payroll Run to GL"
        description="Creates Debit Salary Expense, Credit Statutory Payables, Credit Payroll Payable (PAY-103) and issues all Payslips."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            postRun.mutate(
              {
                salaryExpenseAccountUuid,
                payrollPayableAccountUuid,
                statutoryPayableAccountUuid: hasDeductions ? statutoryPayableAccountUuid : null,
              },
              { onSuccess: () => setIsPostOpen(false) },
            );
          }}
        >
          <ErrorAlert message={getPayrollErrorMessage(postRun.error)} />
          <Select
            label="Salary Expense Account (Debit)"
            placeholder="Select Expense account"
            options={accountOptions}
            value={salaryExpenseAccountUuid}
            onChange={setSalaryExpenseAccountUuid}
          />
          <Select
            label="Payroll / Salaries Payable Account (Credit)"
            placeholder="Select Payroll Payable account"
            options={accountOptions}
            value={payrollPayableAccountUuid}
            onChange={setPayrollPayableAccountUuid}
          />
          {hasDeductions && (
            <Select
              label="Statutory Payables Account (Credit)"
              placeholder="Select Statutory Payable account"
              options={accountOptions}
              value={statutoryPayableAccountUuid}
              onChange={setStatutoryPayableAccountUuid}
            />
          )}
          <LoadingButton
            type="submit"
            isLoading={postRun.isPending}
            disabled={
              !salaryExpenseAccountUuid ||
              !payrollPayableAccountUuid ||
              (hasDeductions && !statutoryPayableAccountUuid)
            }
            loadingLabel="Posting…"
            className="w-full"
          >
            Post &amp; Issue Payslips
          </LoadingButton>
        </form>
      </Drawer>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-ink-muted light:text-light-ink-muted">{label}</dt>
      <dd className="mt-1 text-sm text-ink light:text-light-ink">{value}</dd>
    </div>
  );
}
