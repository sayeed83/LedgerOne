"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { createColumnHelper } from "@tanstack/react-table";
import {
  AccountStatus,
  AccountType,
  BankAccountType,
  CurrencyStatus,
  type AccountResponseDto,
  type BankAccountResponseDto,
  type CurrencyResponseDto,
} from "@ledgerone/shared-types";
import { BuildingIcon, Drawer, ErrorAlert, LoadingButton, Select, TextInput } from "@ledgerone/ui";
import * as accountingService from "@/services/accounting.service";
import type { ApiError } from "@/services/api-client";
import { PageHeader } from "@/components/ui/PageHeader";
import { Toolbar } from "@/components/ui/Toolbar";
import { SearchBox } from "@/components/ui/SearchBox";
import { Pagination } from "@/components/ui/Pagination";
import { DataTable } from "@/components/data/DataTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useCurrentCompany } from "@/hooks/use-current-company";
import { CompanyContextBar } from "@/modules/sales/components/CompanyContextBar";
import { useBankAccountsByCompany, useCreateBankAccount } from "../hooks/use-bank-accounts";
import { getBankingErrorMessage } from "../utils/banking-error-messages";

const PAGE_SIZE = 10;
const columnHelper = createColumnHelper<BankAccountResponseDto>();

const ACCOUNT_TYPE_OPTIONS = [
  { value: BankAccountType.Checking, label: "Checking" },
  { value: BankAccountType.Savings, label: "Savings" },
  { value: BankAccountType.PettyCash, label: "Petty Cash" },
];

export function BankAccountListScreen() {
  const { companyUuid } = useCurrentCompany();

  return (
    <div>
      <PageHeader
        title="Bank Accounts"
        description="Manage bank and cash accounts mapped 1:1 to Asset-type Chart of Accounts entries (Ch.61, BNK-001)."
      />
      <CompanyContextBar />

      {companyUuid && <BankAccountsTable companyUuid={companyUuid} />}
    </div>
  );
}

function BankAccountsTable({ companyUuid }: { companyUuid: string }) {
  const router = useRouter();
  const bankAccountsQuery = useBankAccountsByCompany(companyUuid);
  const createBankAccount = useCreateBankAccount(companyUuid);

  const accountsQuery = useQuery<AccountResponseDto[], ApiError>({
    queryKey: ["accounting", "accounts", "for-bank-select", companyUuid],
    queryFn: () => accountingService.listAccounts({ companyUuid, status: AccountStatus.Active }),
  });
  const currenciesQuery = useQuery<CurrencyResponseDto[], ApiError>({
    queryKey: ["accounting", "currencies", "for-bank-select"],
    queryFn: () => accountingService.listCurrencies(CurrencyStatus.Active),
  });

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [accountName, setAccountName] = useState("");
  const [bankName, setBankName] = useState("");
  const [accountType, setAccountType] = useState<string>(BankAccountType.Checking);
  const [accountNumber, setAccountNumber] = useState("");
  const [accountUuid, setAccountUuid] = useState("");
  const [currencyUuid, setCurrencyUuid] = useState("");
  const [routingCode, setRoutingCode] = useState("");
  const [branchName, setBranchName] = useState("");
  const [notes, setNotes] = useState("");

  const glAccountOptions = useMemo(
    () =>
      (accountsQuery.data ?? [])
        .filter((a) => a.accountType === AccountType.Asset && a.isPostingAccount)
        .map((a) => ({ value: a.uuid, label: `${a.code} — ${a.name}` })),
    [accountsQuery.data],
  );
  const currencyOptions = useMemo(
    () => (currenciesQuery.data ?? []).map((c) => ({ value: c.uuid, label: `${c.isoCode} — ${c.name}` })),
    [currenciesQuery.data],
  );

  const filtered = useMemo(() => {
    const items = bankAccountsQuery.data ?? [];
    const term = search.trim().toLowerCase();
    if (!term) return items;
    return items.filter(
      (b) =>
        b.accountName.toLowerCase().includes(term) ||
        b.bankName.toLowerCase().includes(term) ||
        b.accountType.toLowerCase().includes(term) ||
        b.status.toLowerCase().includes(term),
    );
  }, [bankAccountsQuery.data, search]);

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const columns = useMemo(
    () => [
      columnHelper.accessor("accountName", { header: "Account Name" }),
      columnHelper.accessor("bankName", { header: "Bank" }),
      columnHelper.accessor("accountType", {
        header: "Type",
        cell: (info) => info.getValue().replace(/_/g, " "),
      }),
      columnHelper.accessor("accountNumberMasked", { header: "Account #" }),
      columnHelper.accessor("status", {
        header: "Status",
        cell: (info) => <StatusBadge status={info.getValue()} />,
      }),
    ],
    [],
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
          placeholder="Search by account name, bank, type, or status…"
        />
        <LoadingButton size="sm" isLoading={false} onClick={() => setIsCreateOpen(true)}>
          Add Bank Account
        </LoadingButton>
      </Toolbar>

      <DataTable
        columns={columns}
        data={paged}
        isLoading={bankAccountsQuery.isLoading}
        isError={bankAccountsQuery.isError}
        errorMessage={getBankingErrorMessage(bankAccountsQuery.error)}
        emptyIcon={<BuildingIcon className="h-6 w-6" />}
        emptyTitle={search ? "No Bank Accounts match your search" : "No Bank Accounts yet"}
        emptyDescription={
          search
            ? "Try a different search term."
            : "Add a Bank or Petty Cash account mapped to an Asset GL Account."
        }
        onRowClick={(b) => router.push(`/bank-accounts/${b.uuid}`)}
        getRowKey={(b) => b.uuid}
      />
      <Pagination page={page} pageSize={PAGE_SIZE} totalItems={filtered.length} onPageChange={setPage} />

      <Drawer
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Add Bank Account"
        description="Maps 1:1 to an Active, posting Asset-type GL Account (BNK-001). Account number is masked in views (BNK-003)."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            createBankAccount.mutate(
              {
                companyUuid,
                accountUuid,
                currencyUuid,
                accountName: accountName.trim(),
                bankName: bankName.trim(),
                accountType: accountType as BankAccountType,
                accountNumber: accountNumber.trim(),
                routingCode: routingCode.trim() || null,
                branchName: branchName.trim() || null,
                notes: notes.trim() || null,
              },
              {
                onSuccess: (created) => {
                  setIsCreateOpen(false);
                  router.push(`/bank-accounts/${created.uuid}`);
                },
              },
            );
          }}
        >
          <ErrorAlert message={getBankingErrorMessage(createBankAccount.error)} />
          <TextInput
            label="Account Name"
            placeholder="Operating Checking"
            value={accountName}
            onChange={(e) => setAccountName(e.target.value)}
            required
          />
          <TextInput
            label="Bank Name"
            placeholder="First National Bank"
            value={bankName}
            onChange={(e) => setBankName(e.target.value)}
            required
          />
          <Select
            label="Account Type"
            placeholder="Select account type"
            options={ACCOUNT_TYPE_OPTIONS}
            value={accountType}
            onChange={setAccountType}
          />
          <TextInput
            label="Account Number"
            placeholder="Enter account number"
            value={accountNumber}
            onChange={(e) => setAccountNumber(e.target.value)}
            required
          />
          <Select
            label="Asset GL Account (1:1 Mapping)"
            placeholder="Select Active Asset posting account"
            options={glAccountOptions}
            value={accountUuid}
            onChange={setAccountUuid}
          />
          <Select
            label="Currency"
            placeholder="Select Active Currency"
            options={currencyOptions}
            value={currencyUuid}
            onChange={setCurrencyUuid}
          />
          <TextInput
            label="Routing / IFSC / SWIFT Code"
            placeholder="Optional"
            value={routingCode}
            onChange={(e) => setRoutingCode(e.target.value)}
          />
          <TextInput
            label="Branch Name"
            placeholder="Optional"
            value={branchName}
            onChange={(e) => setBranchName(e.target.value)}
          />
          <TextInput
            label="Notes"
            placeholder="Optional"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
          <LoadingButton
            type="submit"
            isLoading={createBankAccount.isPending}
            disabled={!accountName.trim() || !bankName.trim() || !accountNumber.trim() || !accountUuid || !currencyUuid}
            loadingLabel="Creating…"
            className="w-full"
          >
            Create Bank Account
          </LoadingButton>
        </form>
      </Drawer>
    </div>
  );
}
