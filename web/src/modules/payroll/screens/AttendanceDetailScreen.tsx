"use client";

import { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { AttendanceStatus } from "@ledgerone/shared-types";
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
  Select,
  Skeleton,
  TextInput,
} from "@ledgerone/ui";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useAttendance, useLockAttendance, useUpdateAttendance } from "../hooks/use-attendances";
import { useEmployeesByCompany } from "../hooks/use-employees";
import { getPayrollErrorMessage } from "../utils/payroll-error-messages";
import { ATTENDANCE_STATUS_OPTIONS } from "./AttendanceListScreen";

export function AttendanceDetailScreen() {
  const router = useRouter();
  const params = useParams<{ attendanceUuid: string }>();
  const attendanceUuid = params.attendanceUuid;

  const attendanceQuery = useAttendance(attendanceUuid);
  const companyUuid = attendanceQuery.data?.companyUuid ?? "";
  const employeesQuery = useEmployeesByCompany(companyUuid || null);

  const updateAttendance = useUpdateAttendance(companyUuid, attendanceUuid);
  const lockAttendance = useLockAttendance(companyUuid, attendanceUuid);

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [status, setStatus] = useState<string>(AttendanceStatus.Present);
  const [regularHours, setRegularHours] = useState("8");
  const [overtimeHours, setOvertimeHours] = useState("0");
  const [notes, setNotes] = useState("");

  const record = attendanceQuery.data;

  const employeeLabel = useMemo(() => {
    const uuid = record?.employeeUuid;
    if (!uuid) return "—";
    const match = (employeesQuery.data ?? []).find((e) => e.uuid === uuid);
    return match ? `${match.employeeCode} — ${match.fullName}` : uuid;
  }, [employeesQuery.data, record?.employeeUuid]);

  const openEdit = () => {
    if (!record) return;
    setStatus(record.status);
    setRegularHours(record.regularHours);
    setOvertimeHours(record.overtimeHours);
    setNotes(record.notes ?? "");
    setIsEditOpen(true);
  };

  return (
    <div>
      <PageHeader
        title="Attendance Record"
        description="Daily hours, leave classification (Ch.76.12), and Payroll finalization lock (ATT-001)."
        actions={
          <LoadingButton variant="ghost" size="sm" isLoading={false} onClick={() => router.push("/attendances")}>
            Back to Attendance
          </LoadingButton>
        }
      />

      {attendanceQuery.isLoading && (
        <Card>
          <CardContent className="pt-6">
            <Skeleton variant="text" className="w-1/3" />
          </CardContent>
        </Card>
      )}

      {attendanceQuery.isError && (
        <Alert
          variant="error"
          message={getPayrollErrorMessage(attendanceQuery.error) ?? "Failed to load Attendance record."}
        />
      )}

      {record && (
        <div className="flex flex-col gap-6">
          <ErrorAlert message={getPayrollErrorMessage(lockAttendance.error)} />

          <Card>
            <CardHeader className="flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-500/15 text-primary-400">
                  <CalendarIcon className="h-5 w-5" />
                </span>
                <CardTitle>{record.attendanceDate}</CardTitle>
                <StatusBadge status={record.status} />
              </div>
              {!record.isLocked && (
                <div className="flex items-center gap-2">
                  <LoadingButton size="sm" variant="secondary" isLoading={false} onClick={openEdit}>
                    Edit
                  </LoadingButton>
                  <LoadingButton
                    size="sm"
                    isLoading={lockAttendance.isPending}
                    loadingLabel="Locking…"
                    onClick={() => lockAttendance.mutate()}
                  >
                    Lock for Payroll
                  </LoadingButton>
                </div>
              )}
            </CardHeader>
            <CardContent className="flex flex-col gap-4 pt-4">
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Field label="Employee" value={employeeLabel} />
                <Field label="Regular Hours" value={record.regularHours} />
                <Field label="Overtime Hours" value={record.overtimeHours} />
                <Field label="Lock Status (ATT-001)" value={record.isLocked ? "Locked (Immutable)" : "Open"} />
              </dl>
              {record.notes && <Field label="Notes" value={record.notes} />}
            </CardContent>
          </Card>
        </div>
      )}

      <Drawer
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        title="Edit Attendance"
        description="Unlocked Attendance records can be adjusted prior to Payroll finalization (ATT-001)."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            updateAttendance.mutate(
              {
                status: status as AttendanceStatus,
                regularHours: regularHours.trim() || "0",
                overtimeHours: overtimeHours.trim() || "0",
                notes: notes.trim() || null,
              },
              { onSuccess: () => setIsEditOpen(false) },
            );
          }}
        >
          <ErrorAlert message={getPayrollErrorMessage(updateAttendance.error)} />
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
            isLoading={updateAttendance.isPending}
            loadingLabel="Saving…"
            className="w-full"
          >
            Save Changes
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
