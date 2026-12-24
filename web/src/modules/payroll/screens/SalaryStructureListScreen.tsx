"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { createColumnHelper } from "@tanstack/react-table";
import {
  CurrencyStatus,
  EmployeeStatus,
  type CurrencyResponseDto,
  type SalaryStructureResponseDto,
} from "@ledgerone/shared-types";
import { CoinsIcon, Drawer, ErrorAlert, LoadingButton, Select, TextInput } from "@ledgerone/ui";
import * as accountingService from "@/services/accounting.service";
import type { ApiError } from "@/services/api-client";
import { PageHeader } from "@/components/ui/PageHeader";
import { Toolbar } from "@/components/ui/Toolbar";
import { SearchBox } from "@/components/ui/SearchBox";
import { Pagination } from "@/components/ui/Pagination";
import { DataTable } from "@/components/data/DataTable";
import { useCurrentCompany } from "@/hooks/use-current-company";
import { CompanyContextBar } from "@/modules/sales/components/CompanyContextBar";
import { useEmployeesByCompany } from "../hooks/use-employees";
import {
  useCreateSalaryStructure,
  useSalaryStructuresByCompany,
} from "../hooks/use-payroll-runs";
import { getPayrollErrorMessage } from "../utils/payroll-error-messages";

const PAGE_SIZE = 10;
const columnHelper = createColumnHelper<SalaryStructureResponseDto>();

export function SalaryStructureListScreen() {
  const { companyUuid } = useCurrentCompany();

  return (
    <div>
      <PageHeader
        title="Salary Structures"
        description="Effective-dated Employee pay templates with non-overlapping ranges (Ch.79, SAL-001–SAL-003)."
      />
      <CompanyContextBar />
      {companyUuid && <SalaryTable companyUuid={companyUuid} />}
    </div>
  );
}

function SalaryTable({ companyUuid }: { companyUuid: string }) {
  const salariesQuery = useSalaryStructuresByCompany(companyUuid);
  const employeesQuery = useEmployeesByCompany(companyUuid);
  const currenciesQuery = useQuery<CurrencyResponseDto[], ApiError>({
    queryKey: ["accounting", "currencies", "for-salary-select"],
    queryFn: () => accountingService.listCurrencies(CurrencyStatus.Active),
  });
  const createSalary = useCreateSalaryStructure(companyUuid);

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [employeeUuid, setEmployeeUuid] = useState("");
  const [currencyUuid, setCurrencyUuid] = useState("");
  const [baseSalary, setBaseSalary] = useState("");
  const [allowancesTotal, setAllowancesTotal] = useState("0");
  const [incomeTaxRate, setIncomeTaxRate] = useState("15");
  const [insuranceRate, setInsuranceRate] = useState("5");
  const [otherDeductionsTotal, setOtherDeductionsTotal] = useState("0");
  const [effectiveFrom, setEffectiveFrom] = useState(() => new Date().toISOString().slice(0, 10));
  const [effectiveTo, setEffectiveTo] = useState("");
  const [notes, setNotes] = useState("");

  const employeeByUuid = useMemo(
    () => new Map((employeesQuery.data ?? []).map((e) => [e.uuid, e])),
    [employeesQuery.data],
  );
  const currencyByUuid = useMemo(
    () => new Map((currenciesQuery.data ?? []).map((c) => [c.uuid, c])),
    [currenciesQuery.data],
  );
  const activeEmployeeOptions = useMemo(
    () =>
      (employeesQuery.data ?? [])
        .filter((e) => e.status !== EmployeeStatus.Terminated)
        .map((e) => ({ value: e.uuid, label: `${e.employeeCode} — ${e.fullName}` })),
    [employeesQuery.data],
  );
  const currencyOptions = useMemo(
    () => (currenciesQuery.data ?? []).map((c) => ({ value: c.uuid, label: `${c.isoCode} — ${c.name}` })),
    [currenciesQuery.data],
  );

  const filtered = useMemo(() => {
    const items = salariesQuery.data ?? [];
    const term = search.trim().toLowerCase();
    if (!term) return items;
    return items.filter((s) => {
      const emp = s.employeeUuid ? employeeByUuid.get(s.employeeUuid) : undefined;
      return (
        (emp?.fullName ?? "").toLowerCase().includes(term) ||
        (emp?.employeeCode ?? "").toLowerCase().includes(term) ||
        s.effectiveFrom.toLowerCase().includes(term)
      );
    });
  }, [salariesQuery.data, search, employeeByUuid]);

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
      columnHelper.accessor("currencyUuid", {
        header: "Currency",
        cell: (info) => currencyByUuid.get(info.getValue())?.isoCode ?? info.getValue(),
      }),
      columnHelper.accessor("baseSalary", { header: "Base" }),
      columnHelper.accessor("allowancesTotal", { header: "Allowances" }),
      columnHelper.accessor("incomeTaxRate", { header: "Tax %", cell: (info) => `${info.getValue()}%` }),
      columnHelper.accessor("insuranceRate", { header: "Ins %", cell: (info) => `${info.getValue()}%` }),
      columnHelper.accessor("effectiveFrom", { header: "From" }),
      columnHelper.accessor("effectiveTo", { header: "To", cell: (info) => info.getValue() ?? "Open" }),
    ],
    [employeeByUuid, currencyByUuid],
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
          placeholder="Search by employee or effective date…"
        />
        <LoadingButton size="sm" isLoading={false} onClick={() => setIsCreateOpen(true)}>
          New Salary Structure
        </LoadingButton>
      </Toolbar>

      <DataTable
        columns={columns}
        data={paged}
        isLoading={salariesQuery.isLoading}
        isError={salariesQuery.isError}
        errorMessage={getPayrollErrorMessage(salariesQuery.error)}
        emptyIcon={<CoinsIcon className="h-6 w-6" />}
        emptyTitle={search ? "No Salary Structures match your search" : "No Salary Structures yet"}
        emptyDescription={
          search
            ? "Try a different search term."
            : "Define an effective-dated Salary Structure for each Employee before running Payroll (Ch.79)."
        }
        getRowKey={(s) => s.uuid}
      />
      <Pagination page={page} pageSize={PAGE_SIZE} totalItems={filtered.length} onPageChange={setPage} />

      <Drawer
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="New Salary Structure Version"
        description="Effective date ranges must not overlap for the same Employee (SAL-001). Never mutates past Posted runs (SAL-003)."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            createSalary.mutate(
              {
                employeeUuid,
                currencyUuid,
                baseSalary: baseSalary.trim(),
                allowancesTotal: allowancesTotal.trim() || "0",
                incomeTaxRate: incomeTaxRate.trim() || "0",
                insuranceRate: insuranceRate.trim() || "0",
                otherDeductionsTotal: otherDeductionsTotal.trim() || "0",
                effectiveFrom,
                effectiveTo: effectiveTo || null,
                notes: notes.trim() || null,
              },
              { onSuccess: () => setIsCreateOpen(false) },
            );
          }}
        >
          <ErrorAlert message={getPayrollErrorMessage(createSalary.error)} />
          <Select
            label="Employee"
            placeholder="Select Employee"
            options={activeEmployeeOptions}
            value={employeeUuid}
            onChange={setEmployeeUuid}
          />
          <Select
            label="Currency"
            placeholder="Select Currency"
            options={currencyOptions}
            value={currencyUuid}
            onChange={setCurrencyUuid}
          />
          <TextInput label="Base Salary" placeholder="5500" value={baseSalary} onChange={(e) => setBaseSalary(e.target.value)} required />
          <TextInput label="Allowances Total" placeholder="500" value={allowancesTotal} onChange={(e) => setAllowancesTotal(e.target.value)} />
          <TextInput label="Income Tax Rate (%)" placeholder="15" value={incomeTaxRate} onChange={(e) => setIncomeTaxRate(e.target.value)} />
          <TextInput label="Statutory Insurance Rate (%)" placeholder="5" value={insuranceRate} onChange={(e) => setInsuranceRate(e.target.value)} />
          <TextInput label="Other Fixed Deductions" value={otherDeductionsTotal} onChange={(e) => setOtherDeductionsTotal(e.target.value)} />
          <TextInput label="Effective From" type="date" value={effectiveFrom} onChange={(e) => setEffectiveFrom(e.target.value)} required />
          <TextInput label="Effective To (leave blank for open-ended)" type="date" value={effectiveTo} onChange={(e) => setEffectiveTo(e.target.value)} />
          <TextInput label="Notes" value={notes} onChange={(e) => setNotes(e.target.value)} />
          <LoadingButton
            type="submit"
            isLoading={createSalary.isPending}
            disabled={!employeeUuid || !currencyUuid || !baseSalary.trim() || !effectiveFrom}
            loadingLabel="Saving…"
            className="w-full"
          >
            Save Salary Structure
          </LoadingButton>
        </form>
      </Drawer>
    </div>
  );
}
