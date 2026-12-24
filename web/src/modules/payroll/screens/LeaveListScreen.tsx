"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createColumnHelper } from "@tanstack/react-table";
import {
  EmployeeStatus,
  LeaveType,
  type LeaveRequestResponseDto,
} from "@ledgerone/shared-types";
import {
  CalendarIcon,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Drawer,
  ErrorAlert,
  LoadingButton,
  Select,
  TextInput,
} from "@ledgerone/ui";
import { PageHeader } from "@/components/ui/PageHeader";
import { Toolbar } from "@/components/ui/Toolbar";
import { SearchBox } from "@/components/ui/SearchBox";
import { Pagination } from "@/components/ui/Pagination";
import { DataTable } from "@/components/data/DataTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useCurrentCompany } from "@/hooks/use-current-company";
import { CompanyContextBar } from "@/modules/sales/components/CompanyContextBar";
import { useEmployeesByCompany } from "../hooks/use-employees";
import {
  useCreateLeaveRequest,
  useLeaveBalancesByCompany,
  useLeaveRequestsByCompany,
  useSetLeaveBalance,
} from "../hooks/use-leaves";
import { getPayrollErrorMessage } from "../utils/payroll-error-messages";

const PAGE_SIZE = 10;
const columnHelper = createColumnHelper<LeaveRequestResponseDto>();

export const LEAVE_TYPE_OPTIONS = [
  { value: LeaveType.Vacation, label: "Vacation (Paid, Balance)" },
  { value: LeaveType.Sick, label: "Sick (Paid, Balance)" },
  { value: LeaveType.Personal, label: "Personal (Paid, Balance)" },
  { value: LeaveType.Bereavement, label: "Bereavement (Paid, Exempt)" },
  { value: LeaveType.Unpaid, label: "Unpaid (Exempt)" },
];

export function LeaveListScreen() {
  const { companyUuid } = useCurrentCompany();

  return (
    <div>
      <PageHeader
        title="Leave"
        description="Manage annual Leave balances, requests, approvals (APR-002), and automatic Attendance sync (Ch.77, LEV-001–LEV-003)."
      />
      <CompanyContextBar />
      {companyUuid && <LeaveWorkspace companyUuid={companyUuid} />}
    </div>
  );
}

function LeaveWorkspace({ companyUuid }: { companyUuid: string }) {
  const router = useRouter();
  const currentYear = new Date().getUTCFullYear();
  const requestsQuery = useLeaveRequestsByCompany(companyUuid);
  const balancesQuery = useLeaveBalancesByCompany(companyUuid, currentYear);
  const employeesQuery = useEmployeesByCompany(companyUuid);
  const createRequest = useCreateLeaveRequest(companyUuid);
  const setBalance = useSetLeaveBalance(companyUuid);

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [isReqOpen, setIsReqOpen] = useState(false);
  const [employeeUuid, setEmployeeUuid] = useState("");
  const [leaveType, setLeaveType] = useState<string>(LeaveType.Vacation);
  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [reason, setReason] = useState("");

  const [isBalOpen, setIsBalOpen] = useState(false);
  const [balEmployeeUuid, setBalEmployeeUuid] = useState("");
  const [balLeaveType, setBalLeaveType] = useState<string>(LeaveType.Vacation);
  const [balYear, setBalYear] = useState(String(currentYear));
  const [balAccrued, setBalAccrued] = useState("10");

  const employeeByUuid = useMemo(
    () => new Map((employeesQuery.data ?? []).map((e) => [e.uuid, e])),
    [employeesQuery.data],
  );
  const activeEmployeeOptions = useMemo(
    () =>
      (employeesQuery.data ?? [])
        .filter((e) => e.status !== EmployeeStatus.Terminated)
        .map((e) => ({ value: e.uuid, label: `${e.employeeCode} — ${e.fullName}` })),
    [employeesQuery.data],
  );

  const filtered = useMemo(() => {
    const items = requestsQuery.data ?? [];
    const term = search.trim().toLowerCase();
    if (!term) return items;
    return items.filter((r) => {
      const emp = r.employeeUuid ? employeeByUuid.get(r.employeeUuid) : undefined;
      return (
        r.leaveType.toLowerCase().includes(term) ||
        r.status.toLowerCase().includes(term) ||
        (emp?.fullName ?? "").toLowerCase().includes(term) ||
        (emp?.employeeCode ?? "").toLowerCase().includes(term)
      );
    });
  }, [requestsQuery.data, search, employeeByUuid]);

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const columns = useMemo(
    () => [
      columnHelper.accessor("employeeUuid", {
        header: "Employee",
        cell: (info) => {
          const uuid = info.getValue();
          if (!uuid) return "—";
          const emp = employeeByUuid.get(uuid);
          return emp ? `${emp.employeeCode} — ${emp.fullName}` : uuid;
        },
      }),
      columnHelper.accessor("leaveType", { header: "Type" }),
      columnHelper.accessor("isPaid", {
        header: "Paid (LEV-003)",
        cell: (info) => (info.getValue() ? "Paid" : "Unpaid"),
      }),
      columnHelper.accessor("startDate", { header: "Start" }),
      columnHelper.accessor("endDate", { header: "End" }),
      columnHelper.accessor("daysRequested", { header: "Days" }),
      columnHelper.accessor("status", {
        header: "Status",
        cell: (info) => <StatusBadge status={info.getValue()} />,
      }),
    ],
    [employeeByUuid],
  );

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader className="flex-row items-center justify-between gap-4">
          <CardTitle>Leave Balances ({currentYear})</CardTitle>
          <LoadingButton size="sm" variant="secondary" isLoading={false} onClick={() => setIsBalOpen(true)}>
            Set Leave Balance
          </LoadingButton>
        </CardHeader>
        <CardContent className="pt-4">
          {(balancesQuery.data ?? []).length === 0 ? (
            <p className="text-sm text-ink-muted light:text-light-ink-muted">
              No Leave balances configured for {currentYear} yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-surface-border light:border-light-surface-border text-xs uppercase tracking-wide text-ink-muted light:text-light-ink-muted">
                    <th className="py-2 pr-4">Employee</th>
                    <th className="py-2 pr-4">Leave Type</th>
                    <th className="py-2 pr-4">Accrued</th>
                    <th className="py-2 pr-4">Used</th>
                    <th className="py-2">Remaining</th>
                  </tr>
                </thead>
                <tbody>
                  {(balancesQuery.data ?? []).map((bal) => {
                    const emp = bal.employeeUuid ? employeeByUuid.get(bal.employeeUuid) : undefined;
                    return (
                      <tr
                        key={bal.uuid}
                        className="border-b border-surface-border/60 light:border-light-surface-border/60 last:border-b-0"
                      >
                        <td className="py-3 pr-4">
                          {emp ? `${emp.employeeCode} — ${emp.fullName}` : bal.employeeUuid ?? "—"}
                        </td>
                        <td className="py-3 pr-4">{bal.leaveType}</td>
                        <td className="py-3 pr-4">{bal.accruedDays}</td>
                        <td className="py-3 pr-4">{bal.usedDays}</td>
                        <td className="py-3 font-medium">{bal.remainingDays}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <div>
        <Toolbar>
          <SearchBox
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
            placeholder="Search by employee, leave type, or status…"
          />
          <LoadingButton size="sm" isLoading={false} onClick={() => setIsReqOpen(true)}>
            Request Leave
          </LoadingButton>
        </Toolbar>

        <DataTable
          columns={columns}
          data={paged}
          isLoading={requestsQuery.isLoading}
          isError={requestsQuery.isError}
          errorMessage={getPayrollErrorMessage(requestsQuery.error)}
          emptyIcon={<CalendarIcon className="h-6 w-6" />}
          emptyTitle={search ? "No Leave requests match your search" : "No Leave requests yet"}
          emptyDescription={
            search
              ? "Try a different search term."
              : "Submit a Leave request for Department Head / HR Manager approval."
          }
          onRowClick={(r) => router.push(`/leaves/${r.uuid}`)}
          getRowKey={(r) => r.uuid}
        />
        <Pagination page={page} pageSize={PAGE_SIZE} totalItems={filtered.length} onPageChange={setPage} />
      </div>

      <Drawer
        isOpen={isReqOpen}
        onClose={() => setIsReqOpen(false)}
        title="Request Leave"
        description="Paid/unpaid classification is fixed by Leave type (LEV-003). Dates cannot overlap approved Leave (Ch.77.8)."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            createRequest.mutate(
              {
                employeeUuid,
                leaveType: leaveType as LeaveType,
                startDate,
                endDate,
                reason: reason.trim() || null,
              },
              {
                onSuccess: (created) => {
                  setIsReqOpen(false);
                  router.push(`/leaves/${created.uuid}`);
                },
              },
            );
          }}
        >
          <ErrorAlert message={getPayrollErrorMessage(createRequest.error)} />
          <Select
            label="Employee"
            placeholder="Select Employee"
            options={activeEmployeeOptions}
            value={employeeUuid}
            onChange={setEmployeeUuid}
          />
          <Select
            label="Leave Type (LEV-003)"
            placeholder="Select type"
            options={LEAVE_TYPE_OPTIONS}
            value={leaveType}
            onChange={setLeaveType}
          />
          <TextInput label="Start Date" type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} required />
          <TextInput label="End Date" type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} required />
          <TextInput label="Reason" placeholder="Optional note" value={reason} onChange={(e) => setReason(e.target.value)} />
          <LoadingButton
            type="submit"
            isLoading={createRequest.isPending}
            disabled={!employeeUuid || !startDate || !endDate}
            loadingLabel="Submitting…"
            className="w-full"
          >
            Submit Leave Request
          </LoadingButton>
        </form>
      </Drawer>

      <Drawer
        isOpen={isBalOpen}
        onClose={() => setIsBalOpen(false)}
        title="Set Annual Leave Balance"
        description="Configures accrued entitlement days checked upon approval (LEV-001)."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            setBalance.mutate(
              {
                employeeUuid: balEmployeeUuid,
                leaveType: balLeaveType as LeaveType,
                year: Number(balYear),
                accruedDays: balAccrued.trim(),
              },
              { onSuccess: () => setIsBalOpen(false) },
            );
          }}
        >
          <ErrorAlert message={getPayrollErrorMessage(setBalance.error)} />
          <Select
            label="Employee"
            placeholder="Select Employee"
            options={activeEmployeeOptions}
            value={balEmployeeUuid}
            onChange={setBalEmployeeUuid}
          />
          <Select
            label="Leave Type"
            placeholder="Select type"
            options={LEAVE_TYPE_OPTIONS}
            value={balLeaveType}
            onChange={setBalLeaveType}
          />
          <TextInput label="Year" value={balYear} onChange={(e) => setBalYear(e.target.value)} required />
          <TextInput label="Accrued Days" value={balAccrued} onChange={(e) => setBalAccrued(e.target.value)} required />
          <LoadingButton
            type="submit"
            isLoading={setBalance.isPending}
            disabled={!balEmployeeUuid || !balYear || !balAccrued.trim()}
            loadingLabel="Saving…"
            className="w-full"
          >
            Save Balance
          </LoadingButton>
        </form>
      </Drawer>
    </div>
  );
}
