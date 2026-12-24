"use client";

import { useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Alert,
  BookOpenIcon,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  LoadingButton,
  Skeleton,
} from "@ledgerone/ui";
import { PageHeader } from "@/components/ui/PageHeader";
import { useEmployeesByCompany } from "../hooks/use-employees";
import { usePayslip } from "../hooks/use-payroll-runs";
import { getPayrollErrorMessage } from "../utils/payroll-error-messages";

export function PayslipDetailScreen() {
  const router = useRouter();
  const params = useParams<{ payslipUuid: string }>();
  const payslipUuid = params.payslipUuid;

  const slipQuery = usePayslip(payslipUuid);
  const companyUuid = slipQuery.data?.companyUuid ?? "";
  const employeesQuery = useEmployeesByCompany(companyUuid || null);

  const slip = slipQuery.data;

  const employeeLabel = useMemo(() => {
    const uuid = slip?.employeeUuid;
    if (!uuid) return "—";
    const match = (employeesQuery.data ?? []).find((e) => e.uuid === uuid);
    return match ? `${match.employeeCode} — ${match.fullName}` : uuid;
  }, [employeesQuery.data, slip?.employeeUuid]);

  return (
    <div>
      <PageHeader
        title="Payslip"
        description="Immutable itemized pay statement (Ch.80, PSL-001–PSL-003). Corrections require an adjustment Payslip."
        actions={
          <LoadingButton variant="ghost" size="sm" isLoading={false} onClick={() => router.push("/payslips")}>
            Back to Payslips
          </LoadingButton>
        }
      />

      {slipQuery.isLoading && (
        <Card>
          <CardContent className="pt-6">
            <Skeleton variant="text" className="w-1/3" />
          </CardContent>
        </Card>
      )}

      {slipQuery.isError && (
        <Alert
          variant="error"
          message={getPayrollErrorMessage(slipQuery.error) ?? "Failed to load Payslip."}
        />
      )}

      {slip && (
        <Card>
          <CardHeader className="flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-500/15 text-primary-400">
                <BookOpenIcon className="h-5 w-5" />
              </span>
              <CardTitle>
                {employeeLabel} — {slip.periodStart} to {slip.periodEnd}
              </CardTitle>
            </div>
            {slip.payrollRunUuid && (
              <LoadingButton
                size="sm"
                variant="secondary"
                isLoading={false}
                onClick={() => router.push(`/payroll-runs/${slip.payrollRunUuid}`)}
              >
                View Payroll Run
              </LoadingButton>
            )}
          </CardHeader>
          <CardContent className="flex flex-col gap-6 pt-4">
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Field label="Base Pay" value={slip.basePay} />
              <Field label="Allowances" value={slip.allowancesAmount} />
              <Field label="Gross Pay" value={slip.grossPay} />
              <Field label="Income Tax (PSL-001)" value={slip.incomeTaxAmount} />
              <Field label="Statutory Insurance (PSL-001)" value={slip.insuranceAmount} />
              <Field label="Other Deductions" value={slip.otherDeductionsAmount} />
              <Field label="Unpaid Leave Deduction" value={slip.unpaidLeaveDeduction} />
              <Field label="Total Deductions" value={slip.totalDeductions} />
              <Field label="Net Pay" value={slip.netPay} />
              <Field label="Issued Status" value={slip.issuedAt ? "Issued (Immutable)" : "Draft"} />
              {slip.adjustmentOfPayslipUuid && (
                <Field label="Adjustment Of" value={slip.adjustmentOfPayslipUuid} />
              )}
            </dl>
          </CardContent>
        </Card>
      )}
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
