"use client";

import { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { LeaveStatus } from "@ledgerone/shared-types";
import {
  Alert,
  CalendarIcon,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Drawer,
  ErrorAlert,
  LoadingButton,
  Skeleton,
  TextInput,
} from "@ledgerone/ui";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useEmployeesByCompany } from "../hooks/use-employees";
import {
  useApproveLeaveRequest,
  useLeaveRequest,
  useMarkLeaveTaken,
  useRejectLeaveRequest,
} from "../hooks/use-leaves";
import { getPayrollErrorMessage } from "../utils/payroll-error-messages";

export function LeaveDetailScreen() {
  const router = useRouter();
  const params = useParams<{ leaveRequestUuid: string }>();
  const leaveRequestUuid = params.leaveRequestUuid;

  const leaveQuery = useLeaveRequest(leaveRequestUuid);
  const companyUuid = leaveQuery.data?.companyUuid ?? "";
  const employeesQuery = useEmployeesByCompany(companyUuid || null);

  const approveLeave = useApproveLeaveRequest(companyUuid, leaveRequestUuid);
  const rejectLeave = useRejectLeaveRequest(companyUuid, leaveRequestUuid);
  const markTaken = useMarkLeaveTaken(companyUuid, leaveRequestUuid);

  const [isRejectOpen, setIsRejectOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");

  const leave = leaveQuery.data;
  const actionError = approveLeave.error ?? markTaken.error;

  const employeeLabel = useMemo(() => {
    const uuid = leave?.employeeUuid;
    if (!uuid) return "—";
    const match = (employeesQuery.data ?? []).find((e) => e.uuid === uuid);
    return match ? `${match.employeeCode} — ${match.fullName}` : uuid;
  }, [employeesQuery.data, leave?.employeeUuid]);

  return (
    <div>
      <PageHeader
        title="Leave Request"
        description="Balance check (LEV-001), Attendance sync (LEV-002), fixed paid classification (LEV-003), and segregation of duties (APR-002)."
        actions={
          <LoadingButton variant="ghost" size="sm" isLoading={false} onClick={() => router.push("/leaves")}>
            Back to Leave
          </LoadingButton>
        }
      />

      {leaveQuery.isLoading && (
        <Card>
          <CardContent className="pt-6">
            <Skeleton variant="text" className="w-1/3" />
          </CardContent>
        </Card>
      )}

      {leaveQuery.isError && (
        <Alert
          variant="error"
          message={getPayrollErrorMessage(leaveQuery.error) ?? "Failed to load Leave request."}
        />
      )}

      {leave && (
        <div className="flex flex-col gap-6">
          <ErrorAlert message={getPayrollErrorMessage(actionError)} />

          <Card>
            <CardHeader className="flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-500/15 text-primary-400">
                  <CalendarIcon className="h-5 w-5" />
                </span>
                <CardTitle>
                  {leave.leaveType} ({leave.startDate} to {leave.endDate})
                </CardTitle>
                <StatusBadge status={leave.status} />
              </div>
              <div className="flex items-center gap-2">
                {leave.status === LeaveStatus.Requested && (
                  <>
                    <LoadingButton
                      size="sm"
                      isLoading={approveLeave.isPending}
                      loadingLabel="Approving…"
                      onClick={() => approveLeave.mutate()}
                    >
                      Approve Leave
                    </LoadingButton>
                    <LoadingButton
                      size="sm"
                      variant="ghost"
                      isLoading={false}
                      onClick={() => setIsRejectOpen(true)}
                    >
                      Reject
                    </LoadingButton>
                  </>
                )}
                {leave.status === LeaveStatus.Approved && (
                  <LoadingButton
                    size="sm"
                    isLoading={markTaken.isPending}
                    loadingLabel="Updating…"
                    onClick={() => markTaken.mutate()}
                  >
                    Mark Taken
                  </LoadingButton>
                )}
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 pt-4">
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Field label="Employee" value={employeeLabel} />
                <Field label="Leave Type" value={leave.leaveType} />
                <Field label="Paid Classification (LEV-003)" value={leave.isPaid ? "Paid (ON_LEAVE_PAID)" : "Unpaid (ON_LEAVE_UNPAID)"} />
                <Field label="Start Date" value={leave.startDate} />
                <Field label="End Date" value={leave.endDate} />
                <Field label="Days Requested" value={leave.daysRequested} />
                {leave.rejectionReason && <Field label="Rejection Reason" value={leave.rejectionReason} />}
              </dl>
              {leave.reason && <Field label="Reason" value={leave.reason} />}
            </CardContent>
          </Card>
        </div>
      )}

      <Drawer
        isOpen={isRejectOpen}
        onClose={() => setIsRejectOpen(false)}
        title="Reject Leave Request"
        description="Leave balance and Attendance remain unchanged."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            rejectLeave.mutate(
              { rejectionReason: rejectionReason.trim() || null },
              { onSuccess: () => setIsRejectOpen(false) },
            );
          }}
        >
          <ErrorAlert message={getPayrollErrorMessage(rejectLeave.error)} />
          <TextInput
            label="Rejection Reason"
            placeholder="Optional explanation"
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
          />
          <LoadingButton
            type="submit"
            isLoading={rejectLeave.isPending}
            loadingLabel="Rejecting…"
            className="w-full"
          >
            Confirm Rejection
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
