"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { createColumnHelper } from "@tanstack/react-table";
import {
  type DepartmentResponseDto,
  type EmployeeResponseDto,
  type UserResponseDto,
} from "@ledgerone/shared-types";
import { Drawer, ErrorAlert, LoadingButton, Select, TextInput, UsersIcon } from "@ledgerone/ui";
import * as organizationService from "@/services/organization.service";
import * as userManagementService from "@/services/user-management.service";
import type { ApiError } from "@/services/api-client";
import { PageHeader } from "@/components/ui/PageHeader";
import { Toolbar } from "@/components/ui/Toolbar";
import { SearchBox } from "@/components/ui/SearchBox";
import { Pagination } from "@/components/ui/Pagination";
import { DataTable } from "@/components/data/DataTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useCurrentCompany } from "@/hooks/use-current-company";
import { useCurrentTenant } from "@/hooks/use-current-tenant";
import { CompanyContextBar } from "@/modules/sales/components/CompanyContextBar";
import { useCreateEmployee, useEmployeesByCompany } from "../hooks/use-employees";
import { getPayrollErrorMessage } from "../utils/payroll-error-messages";

const PAGE_SIZE = 10;
const columnHelper = createColumnHelper<EmployeeResponseDto>();

export function EmployeeListScreen() {
  const { tenantUuid } = useCurrentTenant();
  const { companyUuid } = useCurrentCompany();

  return (
    <div>
      <PageHeader
        title="Employees"
        description="HR/Payroll master data distinct from User access identities (Ch.75, EMP-001–EMP-004)."
      />
      <CompanyContextBar />
      {companyUuid && tenantUuid && (
        <EmployeesTable tenantUuid={tenantUuid} companyUuid={companyUuid} />
      )}
    </div>
  );
}

function EmployeesTable({ tenantUuid, companyUuid }: { tenantUuid: string; companyUuid: string }) {
  const router = useRouter();
  const employeesQuery = useEmployeesByCompany(companyUuid);
  const createEmployee = useCreateEmployee(companyUuid);

  const departmentsQuery = useQuery<DepartmentResponseDto[], ApiError>({
    queryKey: ["organization", "departments", tenantUuid, companyUuid],
    queryFn: () => organizationService.listDepartmentsByCompany(tenantUuid, companyUuid),
  });
  const usersQuery = useQuery<UserResponseDto[], ApiError>({
    queryKey: ["users", "for-employee-select", companyUuid],
    queryFn: () => userManagementService.listUsers(companyUuid),
  });

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [employeeCode, setEmployeeCode] = useState("");
  const [fullName, setFullName] = useState("");
  const [departmentUuid, setDepartmentUuid] = useState("");
  const [designation, setDesignation] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [hireDate, setHireDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [linkedUserUuid, setLinkedUserUuid] = useState("");
  const [notes, setNotes] = useState("");

  const departmentByUuid = useMemo(
    () => new Map((departmentsQuery.data ?? []).map((d) => [d.uuid, d])),
    [departmentsQuery.data],
  );
  const departmentOptions = useMemo(
    () => (departmentsQuery.data ?? []).map((d) => ({ value: d.uuid, label: d.departmentName })),
    [departmentsQuery.data],
  );
  const userOptions = useMemo(
    () => [
      { value: "", label: "None (not a system User)" },
      ...(usersQuery.data ?? []).map((u) => ({
        value: u.uuid,
        label: `${u.firstName} ${u.lastName} (${u.email})`,
      })),
    ],
    [usersQuery.data],
  );

  const filtered = useMemo(() => {
    const items = employeesQuery.data ?? [];
    const term = search.trim().toLowerCase();
    if (!term) return items;
    return items.filter(
      (e) =>
        e.employeeCode.toLowerCase().includes(term) ||
        e.fullName.toLowerCase().includes(term) ||
        (e.designation ?? "").toLowerCase().includes(term) ||
        e.status.toLowerCase().includes(term),
    );
  }, [employeesQuery.data, search]);

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const columns = useMemo(
    () => [
      columnHelper.accessor("employeeCode", { header: "Code" }),
      columnHelper.accessor("fullName", { header: "Full Name" }),
      columnHelper.accessor("departmentUuid", {
        header: "Department",
        cell: (info) => departmentByUuid.get(info.getValue())?.departmentName ?? info.getValue(),
      }),
      columnHelper.accessor("designation", {
        header: "Designation",
        cell: (info) => info.getValue() ?? "—",
      }),
      columnHelper.accessor("isCompensationDefined", {
        header: "Compensation",
        cell: (info) => (info.getValue() ? "Defined" : "Pending"),
      }),
      columnHelper.accessor("status", {
        header: "Status",
        cell: (info) => <StatusBadge status={info.getValue()} />,
      }),
    ],
    [departmentByUuid],
  );

  return (
    <div>
      <Toolbar>
        <SearchBox
          value={search}
          onChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          placeholder="Search by code, name, designation, or status…"
        />
        <LoadingButton size="sm" isLoading={false} onClick={() => setIsCreateOpen(true)}>
          Add Employee
        </LoadingButton>
      </Toolbar>

      <DataTable
        columns={columns}
        data={paged}
        isLoading={employeesQuery.isLoading}
        isError={employeesQuery.isError}
        errorMessage={getPayrollErrorMessage(employeesQuery.error)}
        emptyIcon={<UsersIcon className="h-6 w-6" />}
        emptyTitle={search ? "No Employees match your search" : "No Employees yet"}
        emptyDescription={
          search
            ? "Try a different search term."
            : "Add an Employee assigned to a Department (EMP-001) to start HR & Payroll tracking."
        }
        onRowClick={(emp) => router.push(`/employees/${emp.uuid}`)}
        getRowKey={(emp) => emp.uuid}
      />
      <Pagination page={page} pageSize={PAGE_SIZE} totalItems={filtered.length} onPageChange={setPage} />

      <Drawer
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Add Employee"
        description="Name, employee code, hire date, and Department are required (EMP-001, Ch.75.8). Compensation can be configured afterward (EMP-002)."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            createEmployee.mutate(
              {
                companyUuid,
                departmentUuid,
                employeeCode: employeeCode.trim(),
                fullName: fullName.trim(),
                email: email.trim() || null,
                phone: phone.trim() || null,
                designation: designation.trim() || null,
                hireDate,
                linkedUserUuid: linkedUserUuid || null,
                notes: notes.trim() || null,
              },
              {
                onSuccess: (created) => {
                  setIsCreateOpen(false);
                  router.push(`/employees/${created.uuid}`);
                },
              },
            );
          }}
        >
          <ErrorAlert message={getPayrollErrorMessage(createEmployee.error)} />
          <TextInput
            label="Employee Code"
            placeholder="EMP-001"
            value={employeeCode}
            onChange={(e) => setEmployeeCode(e.target.value)}
            required
          />
          <TextInput
            label="Full Name"
            placeholder="Priya Sharma"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />
          <Select
            label="Department (EMP-001)"
            placeholder="Select Department"
            options={departmentOptions}
            value={departmentUuid}
            onChange={setDepartmentUuid}
          />
          <TextInput
            label="Designation"
            placeholder="Senior Accountant"
            value={designation}
            onChange={(e) => setDesignation(e.target.value)}
          />
          <TextInput
            label="Hire Date"
            type="date"
            value={hireDate}
            onChange={(e) => setHireDate(e.target.value)}
            required
          />
          <TextInput label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <TextInput label="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
          <Select
            label="Linked System User (optional cross-ref, EMP-004)"
            placeholder="Select User"
            options={userOptions}
            value={linkedUserUuid}
            onChange={setLinkedUserUuid}
          />
          <TextInput label="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
          <LoadingButton
            type="submit"
            isLoading={createEmployee.isPending}
            disabled={!employeeCode.trim() || !fullName.trim() || !departmentUuid || !hireDate}
            loadingLabel="Creating…"
            className="w-full"
          >
            Create Employee
          </LoadingButton>
        </form>
      </Drawer>
    </div>
  );
}
