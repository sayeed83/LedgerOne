"use client";

import { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  CurrencyStatus,
  EmployeeStatus,
  type CurrencyResponseDto,
  type DepartmentResponseDto,
  type UserResponseDto,
} from "@ledgerone/shared-types";
import {
  Alert,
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
  UsersIcon,
} from "@ledgerone/ui";
import * as accountingService from "@/services/accounting.service";
import * as organizationService from "@/services/organization.service";
import * as userManagementService from "@/services/user-management.service";
import type { ApiError } from "@/services/api-client";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useCurrentTenant } from "@/hooks/use-current-tenant";
import {
  useConfirmEmployee,
  useEmployee,
  useLinkEmployeeUser,
  usePlaceEmployeeOnLeave,
  useReturnEmployeeFromLeave,
  useTerminateEmployee,
  useUpdateEmployee,
  useUpdateEmployeeCompensation,
} from "../hooks/use-employees";
import { getPayrollErrorMessage } from "../utils/payroll-error-messages";

export function EmployeeDetailScreen() {
  const router = useRouter();
  const params = useParams<{ employeeUuid: string }>();
  const employeeUuid = params.employeeUuid;
  const { tenantUuid } = useCurrentTenant();

  const employeeQuery = useEmployee(employeeUuid);
  const companyUuid = employeeQuery.data?.companyUuid ?? "";

  const departmentsQuery = useQuery<DepartmentResponseDto[], ApiError>({
    queryKey: ["organization", "departments", tenantUuid, companyUuid],
    queryFn: () => organizationService.listDepartmentsByCompany(tenantUuid!, companyUuid),
    enabled: Boolean(tenantUuid && companyUuid),
  });
  const currenciesQuery = useQuery<CurrencyResponseDto[], ApiError>({
    queryKey: ["accounting", "currencies", "for-employee-detail"],
    queryFn: () => accountingService.listCurrencies(CurrencyStatus.Active),
  });
  const usersQuery = useQuery<UserResponseDto[], ApiError>({
    queryKey: ["users", "for-employee-detail", companyUuid],
    queryFn: () => userManagementService.listUsers(companyUuid),
    enabled: Boolean(companyUuid),
  });

  const updateEmployee = useUpdateEmployee(companyUuid, employeeUuid);
  const updateCompensation = useUpdateEmployeeCompensation(companyUuid, employeeUuid);
  const linkUser = useLinkEmployeeUser(companyUuid, employeeUuid);
  const confirmEmp = useConfirmEmployee(companyUuid, employeeUuid);
  const leaveEmp = usePlaceEmployeeOnLeave(companyUuid, employeeUuid);
  const returnEmp = useReturnEmployeeFromLeave(companyUuid, employeeUuid);
  const terminateEmp = useTerminateEmployee(companyUuid, employeeUuid);

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [fullName, setFullName] = useState("");
  const [departmentUuid, setDepartmentUuid] = useState("");
  const [designation, setDesignation] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [hireDate, setHireDate] = useState("");
  const [notes, setNotes] = useState("");

  const [isCompOpen, setIsCompOpen] = useState(false);
  const [currencyUuid, setCurrencyUuid] = useState("");
  const [baseSalary, setBaseSalary] = useState("");
  const [allowancesTotal, setAllowancesTotal] = useState("0");
  const [deductionsTotal, setDeductionsTotal] = useState("0");
  const [compensationEffectiveDate, setCompensationEffectiveDate] = useState(() =>
    new Date().toISOString().slice(0, 10),
  );

  const [isLinkOpen, setIsLinkOpen] = useState(false);
  const [linkedUserUuid, setLinkedUserUuid] = useState("");

  const [isTerminateOpen, setIsTerminateOpen] = useState(false);
  const [terminationReason, setTerminationReason] = useState("");

  const emp = employeeQuery.data;
  const isTerminated = emp?.status === EmployeeStatus.Terminated;
  const actionError = confirmEmp.error ?? leaveEmp.error ?? returnEmp.error;

  const departmentLabel = useMemo(() => {
    const uuid = emp?.departmentUuid;
    if (!uuid) return "—";
    return (departmentsQuery.data ?? []).find((d) => d.uuid === uuid)?.departmentName ?? uuid;
  }, [departmentsQuery.data, emp?.departmentUuid]);

  const currencyLabel = useMemo(() => {
    const uuid = emp?.currencyUuid;
    if (!uuid) return "—";
    const match = (currenciesQuery.data ?? []).find((c) => c.uuid === uuid);
    return match ? `${match.isoCode} — ${match.name}` : uuid;
  }, [currenciesQuery.data, emp?.currencyUuid]);

  const userLabel = useMemo(() => {
    const uuid = emp?.userUuid;
    if (!uuid) return "Not linked";
    const match = (usersQuery.data ?? []).find((u) => u.uuid === uuid);
    return match ? `${match.firstName} ${match.lastName} (${match.email})` : uuid;
  }, [usersQuery.data, emp?.userUuid]);

  const departmentOptions = useMemo(
    () => (departmentsQuery.data ?? []).map((d) => ({ value: d.uuid, label: d.departmentName })),
    [departmentsQuery.data],
  );
  const currencyOptions = useMemo(
    () => (currenciesQuery.data ?? []).map((c) => ({ value: c.uuid, label: `${c.isoCode} — ${c.name}` })),
    [currenciesQuery.data],
  );
  const userOptions = useMemo(
    () => [
      { value: "", label: "Unlinked" },
      ...(usersQuery.data ?? []).map((u) => ({
        value: u.uuid,
        label: `${u.firstName} ${u.lastName} (${u.email})`,
      })),
    ],
    [usersQuery.data],
  );

  const openEdit = () => {
    if (!emp) return;
    setFullName(emp.fullName);
    setDepartmentUuid(emp.departmentUuid);
    setDesignation(emp.designation ?? "");
    setEmail(emp.email ?? "");
    setPhone(emp.phone ?? "");
    setHireDate(emp.hireDate);
    setNotes(emp.notes ?? "");
    setIsEditOpen(true);
  };

  const openComp = () => {
    if (!emp) return;
    setCurrencyUuid(emp.currencyUuid ?? "");
    setBaseSalary(emp.baseSalary ?? "");
    setAllowancesTotal(emp.allowancesTotal);
    setDeductionsTotal(emp.deductionsTotal);
    setCompensationEffectiveDate(emp.compensationEffectiveDate ?? new Date().toISOString().slice(0, 10));
    setIsCompOpen(true);
  };

  return (
    <div>
      <PageHeader
        title="Employee"
        description="Employment details, compensation structure (EMP-002), and User cross-reference (EMP-004)."
        actions={
          <LoadingButton variant="ghost" size="sm" isLoading={false} onClick={() => router.push("/employees")}>
            Back to Employees
          </LoadingButton>
        }
      />

      {employeeQuery.isLoading && (
        <Card>
          <CardContent className="pt-6">
            <Skeleton variant="text" className="w-1/3" />
          </CardContent>
        </Card>
      )}

      {employeeQuery.isError && (
        <Alert
          variant="error"
          message={getPayrollErrorMessage(employeeQuery.error) ?? "Failed to load Employee."}
        />
      )}

      {emp && (
        <div className="flex flex-col gap-6">
          <ErrorAlert message={getPayrollErrorMessage(actionError)} />

          <Card>
            <CardHeader className="flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-500/15 text-primary-400">
                  <UsersIcon className="h-5 w-5" />
                </span>
                <CardTitle>
                  {emp.employeeCode} — {emp.fullName}
                </CardTitle>
                <StatusBadge status={emp.status} />
              </div>
              {!isTerminated && (
                <div className="flex flex-wrap items-center gap-2">
                  <LoadingButton size="sm" variant="secondary" isLoading={false} onClick={openEdit}>
                    Edit
                  </LoadingButton>
                  <LoadingButton size="sm" variant="secondary" isLoading={false} onClick={openComp}>
                    Set Compensation
                  </LoadingButton>
                  <LoadingButton
                    size="sm"
                    variant="secondary"
                    isLoading={false}
                    onClick={() => {
                      setLinkedUserUuid(emp.userUuid ?? "");
                      setIsLinkOpen(true);
                    }}
                  >
                    Link User
                  </LoadingButton>
                  {emp.status === EmployeeStatus.OnProbation && (
                    <LoadingButton
                      size="sm"
                      isLoading={confirmEmp.isPending}
                      loadingLabel="Confirming…"
                      onClick={() => confirmEmp.mutate()}
                    >
                      Confirm Active
                    </LoadingButton>
                  )}
                  {emp.status === EmployeeStatus.Active && (
                    <LoadingButton
                      size="sm"
                      variant="secondary"
                      isLoading={leaveEmp.isPending}
                      loadingLabel="Updating…"
                      onClick={() => leaveEmp.mutate()}
                    >
                      Place On Leave
                    </LoadingButton>
                  )}
                  {emp.status === EmployeeStatus.OnLeave && (
                    <LoadingButton
                      size="sm"
                      isLoading={returnEmp.isPending}
                      loadingLabel="Updating…"
                      onClick={() => returnEmp.mutate()}
                    >
                      Return to Active
                    </LoadingButton>
                  )}
                  <LoadingButton size="sm" variant="ghost" isLoading={false} onClick={() => setIsTerminateOpen(true)}>
                    Terminate
                  </LoadingButton>
                </div>
              )}
            </CardHeader>
            <CardContent className="flex flex-col gap-4 pt-4">
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Field label="Department" value={departmentLabel} />
                <Field label="Designation" value={emp.designation ?? "—"} />
                <Field label="Hire Date" value={emp.hireDate} />
                <Field label="Email" value={emp.email ?? "—"} />
                <Field label="Phone" value={emp.phone ?? "—"} />
                <Field label="Linked System User (EMP-004)" value={userLabel} />
                <Field label="Compensation Status" value={emp.isCompensationDefined ? "Defined (Payroll Eligible)" : "Pending"} />
                <Field label="Currency" value={currencyLabel} />
                <Field label="Base Salary" value={emp.baseSalary ?? "—"} />
                <Field label="Allowances" value={emp.allowancesTotal} />
                <Field label="Deductions" value={emp.deductionsTotal} />
                <Field label="Effective Date" value={emp.compensationEffectiveDate ?? "—"} />
                {emp.terminationReason && <Field label="Termination Reason" value={emp.terminationReason} />}
              </dl>
              {emp.notes && <Field label="Notes" value={emp.notes} />}
            </CardContent>
          </Card>
        </div>
      )}

      <Drawer
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        title="Edit Employee"
        description="Update employment details and Department assignment."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            updateEmployee.mutate(
              {
                departmentUuid,
                fullName: fullName.trim(),
                designation: designation.trim() || null,
                email: email.trim() || null,
                phone: phone.trim() || null,
                hireDate,
                notes: notes.trim() || null,
              },
              { onSuccess: () => setIsEditOpen(false) },
            );
          }}
        >
          <ErrorAlert message={getPayrollErrorMessage(updateEmployee.error)} />
          <TextInput label="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
          <Select
            label="Department"
            placeholder="Select Department"
            options={departmentOptions}
            value={departmentUuid}
            onChange={setDepartmentUuid}
          />
          <TextInput label="Designation" value={designation} onChange={(e) => setDesignation(e.target.value)} />
          <TextInput label="Hire Date" type="date" value={hireDate} onChange={(e) => setHireDate(e.target.value)} required />
          <TextInput label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <TextInput label="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
          <TextInput label="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
          <LoadingButton
            type="submit"
            isLoading={updateEmployee.isPending}
            disabled={!fullName.trim() || !departmentUuid || !hireDate}
            loadingLabel="Saving…"
            className="w-full"
          >
            Save Changes
          </LoadingButton>
        </form>
      </Drawer>

      <Drawer
        isOpen={isCompOpen}
        onClose={() => setIsCompOpen(false)}
        title="Set Compensation Structure"
        description="Requires HR Manager approval permission (payroll.employee.manage_compensation, Ch.75.13, EMP-002)."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            updateCompensation.mutate(
              {
                currencyUuid,
                baseSalary: baseSalary.trim(),
                allowancesTotal: allowancesTotal.trim() || "0",
                deductionsTotal: deductionsTotal.trim() || "0",
                compensationEffectiveDate,
              },
              { onSuccess: () => setIsCompOpen(false) },
            );
          }}
        >
          <ErrorAlert message={getPayrollErrorMessage(updateCompensation.error)} />
          <Select
            label="Currency"
            placeholder="Select currency"
            options={currencyOptions}
            value={currencyUuid}
            onChange={setCurrencyUuid}
          />
          <TextInput
            label="Base Salary"
            placeholder="8500"
            value={baseSalary}
            onChange={(e) => setBaseSalary(e.target.value)}
            required
          />
          <TextInput
            label="Allowances Total"
            value={allowancesTotal}
            onChange={(e) => setAllowancesTotal(e.target.value)}
          />
          <TextInput
            label="Deductions Total"
            value={deductionsTotal}
            onChange={(e) => setDeductionsTotal(e.target.value)}
          />
          <TextInput
            label="Effective Date"
            type="date"
            value={compensationEffectiveDate}
            onChange={(e) => setCompensationEffectiveDate(e.target.value)}
            required
          />
          <LoadingButton
            type="submit"
            isLoading={updateCompensation.isPending}
            disabled={!currencyUuid || !baseSalary.trim() || !compensationEffectiveDate}
            loadingLabel="Saving…"
            className="w-full"
          >
            Save Compensation
          </LoadingButton>
        </form>
      </Drawer>

      <Drawer
        isOpen={isLinkOpen}
        onClose={() => setIsLinkOpen(false)}
        title="Link System User"
        description="Explicit cross-reference only — never merges Employee and User records (EMP-004)."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            linkUser.mutate(
              { linkedUserUuid: linkedUserUuid || null },
              { onSuccess: () => setIsLinkOpen(false) },
            );
          }}
        >
          <ErrorAlert message={getPayrollErrorMessage(linkUser.error)} />
          <Select
            label="System User"
            placeholder="Select User"
            options={userOptions}
            value={linkedUserUuid}
            onChange={setLinkedUserUuid}
          />
          <LoadingButton
            type="submit"
            isLoading={linkUser.isPending}
            loadingLabel="Saving…"
            className="w-full"
          >
            Save Cross-Reference
          </LoadingButton>
        </form>
      </Drawer>

      <Drawer
        isOpen={isTerminateOpen}
        onClose={() => setIsTerminateOpen(false)}
        title="Terminate Employee"
        description="Marks the Employee Terminated instead of deleting, preserving audit history (EMP-003)."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            terminateEmp.mutate(
              { reason: terminationReason.trim() || null },
              { onSuccess: () => setIsTerminateOpen(false) },
            );
          }}
        >
          <ErrorAlert message={getPayrollErrorMessage(terminateEmp.error)} />
          <TextInput
            label="Reason"
            placeholder="Optional explanation (e.g., resignation)"
            value={terminationReason}
            onChange={(e) => setTerminationReason(e.target.value)}
          />
          <LoadingButton
            type="submit"
            isLoading={terminateEmp.isPending}
            loadingLabel="Terminating…"
            className="w-full"
          >
            Confirm Termination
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
