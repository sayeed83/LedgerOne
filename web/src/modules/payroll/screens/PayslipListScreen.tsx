"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createColumnHelper } from "@tanstack/react-table";
import { type PayslipResponseDto } from "@ledgerone/shared-types";
import { BookOpenIcon } from "@ledgerone/ui";
import { PageHeader } from "@/components/ui/PageHeader";
import { Toolbar } from "@/components/ui/Toolbar";
import { SearchBox } from "@/components/ui/SearchBox";
import { Pagination } from "@/components/ui/Pagination";
import { DataTable } from "@/components/data/DataTable";
import { useCurrentCompany } from "@/hooks/use-current-company";
import { CompanyContextBar } from "@/modules/sales/components/CompanyContextBar";
import { useEmployeesByCompany } from "../hooks/use-employees";
import { usePayslipsByCompany } from "../hooks/use-payroll-runs";
import { getPayrollErrorMessage } from "../utils/payroll-error-messages";

const PAGE_SIZE = 10;
const columnHelper = createColumnHelper<PayslipResponseDto>();

export function PayslipListScreen() {
  const { companyUuid } = useCurrentCompany();

  return (
    <div>
      <PageHeader
        title="Payslips"
        description="Immutable itemized Employee pay statements reconciled to Payroll Runs (Ch.80, PSL-001–PSL-003)."
      />
      <CompanyContextBar />
      {companyUuid && <PayslipsTable companyUuid={companyUuid} />}
    </div>
  );
}

function PayslipsTable({ companyUuid }: { companyUuid: string }) {
  const router = useRouter();
  const payslipsQuery = usePayslipsByCompany(companyUuid);
  const employeesQuery = useEmployeesByCompany(companyUuid);

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const employeeByUuid = useMemo(
    () => new Map((employeesQuery.data ?? []).map((e) => [e.uuid, e])),
    [employeesQuery.data],
  );

  const filtered = useMemo(() => {
    const items = payslipsQuery.data ?? [];
    const term = search.trim().toLowerCase();
    if (!term) return items;
    return items.filter((p) => {
      const emp = p.employeeUuid ? employeeByUuid.get(p.employeeUuid) : undefined;
      return (
        (emp?.fullName ?? "").toLowerCase().includes(term) ||
        (emp?.employeeCode ?? "").toLowerCase().includes(term) ||
        p.periodStart.toLowerCase().includes(term)
      );
    });
  }, [payslipsQuery.data, search, employeeByUuid]);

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
      columnHelper.accessor("periodStart", { header: "From" }),
      columnHelper.accessor("periodEnd", { header: "To" }),
      columnHelper.accessor("grossPay", { header: "Gross Pay" }),
      columnHelper.accessor("totalDeductions", { header: "Deductions" }),
      columnHelper.accessor("netPay", { header: "Net Pay" }),
      columnHelper.accessor("issuedAt", {
        header: "Issued",
        cell: (info) => (info.getValue() ? "Issued" : "Draft"),
      }),
    ],
    [employeeByUuid],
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
          placeholder="Search by employee or period…"
        />
      </Toolbar>

      <DataTable
        columns={columns}
        data={paged}
        isLoading={payslipsQuery.isLoading}
        isError={payslipsQuery.isError}
        errorMessage={getPayrollErrorMessage(payslipsQuery.error)}
        emptyIcon={<BookOpenIcon className="h-6 w-6" />}
        emptyTitle={search ? "No Payslips match your search" : "No Payslips yet"}
        emptyDescription={
          search
            ? "Try a different search term."
            : "Payslips are generated automatically when you calculate a Payroll Run."
        }
        onRowClick={(p) => router.push(`/payslips/${p.uuid}`)}
        getRowKey={(p) => p.uuid}
      />
      <Pagination page={page} pageSize={PAGE_SIZE} totalItems={filtered.length} onPageChange={setPage} />
    </div>
  );
}
