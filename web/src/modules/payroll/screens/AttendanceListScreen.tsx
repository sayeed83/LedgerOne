"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createColumnHelper } from "@tanstack/react-table";
import {
  AttendanceStatus,
  EmployeeStatus,
  type AttendanceResponseDto,
} from "@ledgerone/shared-types";
import {
  CalendarIcon,
  Card,
  CardContent,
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
import {
  useAttendancesByCompany,
  useCreateAttendance,
  useLockAttendancePeriod,
} from "../hooks/use-attendances";
import { useEmployeesByCompany } from "../hooks/use-employees";
import { getPayrollErrorMessage } from "../utils/payroll-error-messages";

const PAGE_SIZE = 10;
const columnHelper = createColumnHelper<AttendanceResponseDto>();

export const ATTENDANCE_STATUS_OPTIONS = [
  { value: AttendanceStatus.Present, label: "Present" },
  { value: AttendanceStatus.Absent, label: "Absent" },
  { value: AttendanceStatus.HalfDay, label: "Half Day" },
  { value: AttendanceStatus.OnLeavePaid, label: "On Leave — Paid" },
  { value: AttendanceStatus.OnLeaveUnpaid, label: "On Leave — Unpaid" },
];

export function AttendanceListScreen() {
  const { companyUuid } = useCurrentCompany();

  return (
    <div>
      <PageHeader
        title="Attendance"
        description="Track daily working hours, overtime, paid/unpaid leave status, and Payroll period locks (Ch.76, ATT-001)."
      />
      <CompanyContextBar />
      {companyUuid && <AttendanceTable companyUuid={companyUuid} />}
    </div>
  );
}

function AttendanceTable({ companyUuid }: { companyUuid: string }) {
  const router = useRouter();
  const attendancesQuery = useAttendancesByCompany(companyUuid);
  const employeesQuery = useEmployeesByCompany(companyUuid);
  const createAttendance = useCreateAttendance(companyUuid);
  const lockPeriod = useLockAttendancePeriod(companyUuid);

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [employeeUuid, setEmployeeUuid] = useState("");
  const [attendanceDate, setAttendanceDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [status, setStatus] = useState<string>(AttendanceStatus.Present);
  const [regularHours, setRegularHours] = useState("8");
  const [overtimeHours, setOvertimeHours] = useState("0");
  const [notes, setNotes] = useState("");

  const [isLockOpen, setIsLockOpen] = useState(false);
  const [fromDate, setFromDate] = useState(() => {
    const d = new Date();
    return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1)).toISOString().slice(0, 10);
  });
  const [toDate, setToDate] = useState(() => new Date().toISOString().slice(0, 10));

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

  const items = useMemo(() => attendancesQuery.data ?? [], [attendancesQuery.data]);
  const totalRegular = useMemo(
    () => items.reduce((sum, a) => sum + Number(a.regularHours), 0).toFixed(2),
    [items],
  );
  const totalOvertime = useMemo(
    () => items.reduce((sum, a) => sum + Number(a.overtimeHours), 0).toFixed(2),
    [items],
  );
  const lockedCount = useMemo(() => items.filter((a) => a.isLocked).length, [items]);

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return items;
    return items.filter((a) => {
      const emp = a.employeeUuid ? employeeByUuid.get(a.employeeUuid) : undefined;
      return (
        a.attendanceDate.toLowerCase().includes(term) ||
        a.status.toLowerCase().includes(term) ||
        (emp?.fullName ?? "").toLowerCase().includes(term) ||
        (emp?.employeeCode ?? "").toLowerCase().includes(term)
      );
    });
  }, [items, search, employeeByUuid]);

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const columns = useMemo(
    () => [
      columnHelper.accessor("attendanceDate", { header: "Date" }),
      columnHelper.accessor("employeeUuid", {
        header: "Employee",
        cell: (info) => {
          const uuid = info.getValue();
          if (!uuid) return "—";
          const emp = employeeByUuid.get(uuid);
          return emp ? `${emp.employeeCode} — ${emp.fullName}` : uuid;
        },
      }),
      columnHelper.accessor("status", {
        header: "Status",
        cell: (info) => <StatusBadge status={info.getValue()} />,
      }),
      columnHelper.accessor("regularHours", { header: "Regular Hrs" }),
      columnHelper.accessor("overtimeHours", { header: "Overtime Hrs" }),
      columnHelper.accessor("isLocked", {
        header: "Lock",
        cell: (info) => (info.getValue() ? "Locked" : "Open"),
      }),
    ],
    [employeeByUuid],
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs font-medium uppercase tracking-wide text-ink-muted light:text-light-ink-muted">
              Regular Hours
            </p>
            <p className="mt-1 text-2xl font-semibold text-ink light:text-light-ink">{totalRegular}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs font-medium uppercase tracking-wide text-ink-muted light:text-light-ink-muted">
              Overtime Hours
            </p>
            <p className="mt-1 text-2xl font-semibold text-ink light:text-light-ink">{totalOvertime}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-5">
            <p className="text-xs font-medium uppercase tracking-wide text-ink-muted light:text-light-ink-muted">
              Locked Records (ATT-001)
            </p>
            <p className="mt-1 text-2xl font-semibold text-ink light:text-light-ink">
              {lockedCount} / {items.length}
            </p>
          </CardContent>
        </Card>
      </div>

      <Toolbar>
        <SearchBox
          value={search}
          onChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          placeholder="Search by employee, date, or status…"
        />
        <div className="flex items-center gap-2">
          <LoadingButton size="sm" variant="secondary" isLoading={false} onClick={() => setIsLockOpen(true)}>
            Lock Period
          </LoadingButton>
          <LoadingButton size="sm" isLoading={false} onClick={() => setIsCreateOpen(true)}>
            Record Attendance
          </LoadingButton>
        </div>
      </Toolbar>

      <DataTable
        columns={columns}
        data={paged}
        isLoading={attendancesQuery.isLoading}
        isError={attendancesQuery.isError}
        errorMessage={getPayrollErrorMessage(attendancesQuery.error)}
        emptyIcon={<CalendarIcon className="h-6 w-6" />}
        emptyTitle={search ? "No Attendance matches your search" : "No Attendance records yet"}
        emptyDescription={
          search
            ? "Try a different search term."
            : "Record daily Employee attendance hours and statuses."
        }
        onRowClick={(att) => router.push(`/attendances/${att.uuid}`)}
        getRowKey={(att) => att.uuid}
      />
      <Pagination page={page} pageSize={PAGE_SIZE} totalItems={filtered.length} onPageChange={setPage} />

      <Drawer
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Record Attendance"
        description="One status per Employee per calendar day (Ch.76.8)."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            createAttendance.mutate(
              {
                employeeUuid,
                attendanceDate,
                status: status as AttendanceStatus,
                regularHours: regularHours.trim() || "0",
                overtimeHours: overtimeHours.trim() || "0",
                notes: notes.trim() || null,
              },
              {
                onSuccess: (created) => {
                  setIsCreateOpen(false);
                  router.push(`/attendances/${created.uuid}`);
                },
              },
            );
          }}
        >
          <ErrorAlert message={getPayrollErrorMessage(createAttendance.error)} />
          <Select
            label="Employee"
            placeholder="Select Employee"
            options={activeEmployeeOptions}
            value={employeeUuid}
            onChange={setEmployeeUuid}
          />
          <TextInput
            label="Date"
            type="date"
            value={attendanceDate}
            onChange={(e) => setAttendanceDate(e.target.value)}
            required
          />
          <Select
            label="Status"
            placeholder="Select status"
            options={ATTENDANCE_STATUS_OPTIONS}
            value={status}
            onChange={setStatus}
          />
          <TextInput label="Regular Hours" value={regularHours} onChange={(e) => setRegularHours(e.target.value)} />
          <TextInput label="Overtime Hours" value={overtimeHours} onChange={(e) => setOvertimeHours(e.target.value)} />
          <TextInput label="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
          <LoadingButton
            type="submit"
            isLoading={createAttendance.isPending}
            disabled={!employeeUuid || !attendanceDate}
            loadingLabel="Recording…"
            className="w-full"
          >
            Save Attendance
          </LoadingButton>
        </form>
      </Drawer>

      <Drawer
        isOpen={isLockOpen}
        onClose={() => setIsLockOpen(false)}
        title="Lock Attendance Period"
        description="Finalizes and locks all Attendance records in the date range for Payroll (ATT-001). Locked records cannot be edited."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            lockPeriod.mutate(
              { companyUuid, fromDate, toDate },
              { onSuccess: () => setIsLockOpen(false) },
            );
          }}
        >
          <ErrorAlert message={getPayrollErrorMessage(lockPeriod.error)} />
          <TextInput label="From Date" type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} required />
          <TextInput label="To Date" type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} required />
          <LoadingButton
            type="submit"
            isLoading={lockPeriod.isPending}
            disabled={!fromDate || !toDate}
            loadingLabel="Locking…"
            className="w-full"
          >
            Finalize &amp; Lock Period
          </LoadingButton>
        </form>
      </Drawer>
    </div>
  );
}
