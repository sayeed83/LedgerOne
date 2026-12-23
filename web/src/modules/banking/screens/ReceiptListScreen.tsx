"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { createColumnHelper } from "@tanstack/react-table";
import {
  AccountStatus,
  BankAccountStatus,
  ReceiptPaymentMethod,
  ReceiptSourceType,
  type AccountResponseDto,
  type CustomerResponseDto,
  type ReceiptResponseDto,
} from "@ledgerone/shared-types";
import { CoinsIcon, Drawer, ErrorAlert, LoadingButton, Select, TextInput } from "@ledgerone/ui";
import * as accountingService from "@/services/accounting.service";
import * as salesService from "@/services/sales.service";
import type { ApiError } from "@/services/api-client";
import { PageHeader } from "@/components/ui/PageHeader";
import { Toolbar } from "@/components/ui/Toolbar";
import { SearchBox } from "@/components/ui/SearchBox";
import { Pagination } from "@/components/ui/Pagination";
import { DataTable } from "@/components/data/DataTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useCurrentCompany } from "@/hooks/use-current-company";
import { CompanyContextBar } from "@/modules/sales/components/CompanyContextBar";
import { useBankAccountsByCompany } from "../hooks/use-bank-accounts";
import { useCreateReceipt, useReceiptsByCompany } from "../hooks/use-receipts";
import { getBankingErrorMessage } from "../utils/banking-error-messages";

const PAGE_SIZE = 10;
const columnHelper = createColumnHelper<ReceiptResponseDto>();

const SOURCE_OPTIONS = [
  { value: ReceiptSourceType.Customer, label: "Customer" },
  { value: ReceiptSourceType.Other, label: "Other (Refund / Income)" },
];

const PAYMENT_METHOD_OPTIONS = [
  { value: ReceiptPaymentMethod.BankTransfer, label: "Bank Transfer" },
  { value: ReceiptPaymentMethod.Cheque, label: "Cheque" },
  { value: ReceiptPaymentMethod.Cash, label: "Cash" },
  { value: ReceiptPaymentMethod.Card, label: "Card" },
  { value: ReceiptPaymentMethod.Other, label: "Other" },
];

export function ReceiptListScreen() {
  const { companyUuid } = useCurrentCompany();

  return (
    <div>
      <PageHeader
        title="Receipts"
        description="Record incoming funds into Active Bank Accounts and post Debit Bank / Credit AR or Income Journal Entries (Ch.62)."
      />
      <CompanyContextBar />

      {companyUuid && <ReceiptsTable companyUuid={companyUuid} />}
    </div>
  );
}

function ReceiptsTable({ companyUuid }: { companyUuid: string }) {
  const router = useRouter();
  const receiptsQuery = useReceiptsByCompany(companyUuid);
  const createReceipt = useCreateReceipt(companyUuid);

  const bankAccountsQuery = useBankAccountsByCompany(companyUuid, BankAccountStatus.Active);
  const accountsQuery = useQuery<AccountResponseDto[], ApiError>({
    queryKey: ["accounting", "accounts", "for-receipt-select", companyUuid],
    queryFn: () => accountingService.listAccounts({ companyUuid, status: AccountStatus.Active }),
  });
  const customersQuery = useQuery<CustomerResponseDto[], ApiError>({
    queryKey: ["sales", "customers", "for-receipt-select", companyUuid],
    queryFn: () => salesService.listCustomersByCompany(companyUuid),
  });

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [receiptNumber, setReceiptNumber] = useState("");
  const [receiptDate, setReceiptDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [bankAccountUuid, setBankAccountUuid] = useState("");
  const [sourceType, setSourceType] = useState<string>(ReceiptSourceType.Customer);
  const [customerUuid, setCustomerUuid] = useState("");
  const [counterAccountUuid, setCounterAccountUuid] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<string>(ReceiptPaymentMethod.BankTransfer);
  const [amount, setAmount] = useState("");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [notes, setNotes] = useState("");

  const bankAccountOptions = useMemo(
    () =>
      (bankAccountsQuery.data ?? []).map((b) => ({
        value: b.uuid,
        label: `${b.accountName} — ${b.bankName} (${b.accountNumberMasked})`,
      })),
    [bankAccountsQuery.data],
  );
  const accountOptions = useMemo(
    () =>
      (accountsQuery.data ?? [])
        .filter((a) => a.isPostingAccount)
        .map((a) => ({ value: a.uuid, label: `${a.code} — ${a.name}` })),
    [accountsQuery.data],
  );
  const customerOptions = useMemo(
    () => (customersQuery.data ?? []).map((c) => ({ value: c.uuid, label: c.name })),
    [customersQuery.data],
  );

  const filtered = useMemo(() => {
    const items = receiptsQuery.data ?? [];
    const term = search.trim().toLowerCase();
    if (!term) return items;
    return items.filter(
      (r) =>
        r.receiptNumber.toLowerCase().includes(term) ||
        r.sourceType.toLowerCase().includes(term) ||
        r.paymentMethod.toLowerCase().includes(term) ||
        r.status.toLowerCase().includes(term),
    );
  }, [receiptsQuery.data, search]);

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const columns = useMemo(
    () => [
      columnHelper.accessor("receiptNumber", { header: "Receipt #" }),
      columnHelper.accessor("status", {
        header: "Status",
        cell: (info) => <StatusBadge status={info.getValue()} />,
      }),
      columnHelper.accessor("sourceType", { header: "Source" }),
      columnHelper.accessor("paymentMethod", {
        header: "Method",
        cell: (info) => info.getValue().replace(/_/g, " "),
      }),
      columnHelper.accessor("receiptDate", { header: "Date" }),
      columnHelper.accessor("amount", { header: "Amount" }),
    ],
    [],
  );

  const needsCustomer = sourceType === ReceiptSourceType.Customer;

  return (
    <div>
      <Toolbar>
        <SearchBox
          value={search}
          onChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          placeholder="Search by receipt #, source, method, or status…"
        />
        <LoadingButton size="sm" isLoading={false} onClick={() => setIsCreateOpen(true)}>
          Record Receipt
        </LoadingButton>
      </Toolbar>

      <DataTable
        columns={columns}
        data={paged}
        isLoading={receiptsQuery.isLoading}
        isError={receiptsQuery.isError}
        errorMessage={getBankingErrorMessage(receiptsQuery.error)}
        emptyIcon={<CoinsIcon className="h-6 w-6" />}
        emptyTitle={search ? "No Receipts match your search" : "No Receipts yet"}
        emptyDescription={
          search ? "Try a different search term." : "Record incoming Customer payments or refunds into a Bank Account."
        }
        onRowClick={(r) => router.push(`/receipts/${r.uuid}`)}
        getRowKey={(r) => r.uuid}
      />
      <Pagination page={page} pageSize={PAGE_SIZE} totalItems={filtered.length} onPageChange={setPage} />

      <Drawer
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Record Receipt Voucher"
        description="Creates a Draft Receipt into an Active Bank Account (RCP-001). Posting debits the Bank GL and credits the Counter Account (RCP-003)."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            createReceipt.mutate(
              {
                bankAccountUuid,
                receiptNumber: receiptNumber.trim(),
                receiptDate,
                sourceType: sourceType as ReceiptSourceType,
                customerUuid: needsCustomer ? customerUuid : null,
                counterAccountUuid,
                paymentMethod: paymentMethod as ReceiptPaymentMethod,
                amount: amount.trim(),
                referenceNumber: referenceNumber.trim() || null,
                notes: notes.trim() || null,
              },
              {
                onSuccess: (created) => {
                  setIsCreateOpen(false);
                  router.push(`/receipts/${created.uuid}`);
                },
              },
            );
          }}
        >
          <ErrorAlert message={getBankingErrorMessage(createReceipt.error)} />
          <TextInput
            label="Receipt Number"
            placeholder="RCP-2027-001"
            value={receiptNumber}
            onChange={(e) => setReceiptNumber(e.target.value)}
            required
          />
          <TextInput
            label="Receipt Date"
            type="date"
            value={receiptDate}
            onChange={(e) => setReceiptDate(e.target.value)}
            required
          />
          <Select
            label="Receiving Bank Account"
            placeholder="Select Active Bank Account"
            options={bankAccountOptions}
            value={bankAccountUuid}
            onChange={setBankAccountUuid}
          />
          <Select
            label="Source Type"
            placeholder="Select source"
            options={SOURCE_OPTIONS}
            value={sourceType}
            onChange={setSourceType}
          />
          {needsCustomer && (
            <Select
              label="Customer"
              placeholder="Select Customer"
              options={customerOptions}
              value={customerUuid}
              onChange={setCustomerUuid}
            />
          )}
          <Select
            label="Counter Account (Credit — AR or Income/Other)"
            placeholder="Select GL account"
            options={accountOptions}
            value={counterAccountUuid}
            onChange={setCounterAccountUuid}
          />
          <Select
            label="Payment Method"
            placeholder="Select method"
            options={PAYMENT_METHOD_OPTIONS}
            value={paymentMethod}
            onChange={setPaymentMethod}
          />
          <TextInput
            label="Amount"
            placeholder="0.00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
          <TextInput
            label="Reference Number"
            placeholder="Cheque # or bank transfer ref (optional)"
            value={referenceNumber}
            onChange={(e) => setReferenceNumber(e.target.value)}
          />
          <TextInput
            label="Notes"
            placeholder="Optional"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
          <LoadingButton
            type="submit"
            isLoading={createReceipt.isPending}
            disabled={
              !receiptNumber.trim() ||
              !bankAccountUuid ||
              !counterAccountUuid ||
              !amount.trim() ||
              (needsCustomer && !customerUuid)
            }
            loadingLabel="Recording…"
            className="w-full"
          >
            Create Draft Receipt
          </LoadingButton>
        </form>
      </Drawer>
    </div>
  );
}
