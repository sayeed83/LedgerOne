"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { createColumnHelper } from "@tanstack/react-table";
import {
  AccountStatus,
  BankAccountStatus,
  PaymentRecipientType,
  ReceiptPaymentMethod,
  type AccountResponseDto,
  type PaymentResponseDto,
  type VendorResponseDto,
} from "@ledgerone/shared-types";
import { CoinsIcon, Drawer, ErrorAlert, LoadingButton, Select, TextInput } from "@ledgerone/ui";
import * as accountingService from "@/services/accounting.service";
import * as purchaseService from "@/services/purchase.service";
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
import { useCreatePayment, usePaymentsByCompany } from "../hooks/use-payments";
import { getBankingErrorMessage } from "../utils/banking-error-messages";

const PAGE_SIZE = 10;
const columnHelper = createColumnHelper<PaymentResponseDto>();

const RECIPIENT_OPTIONS = [
  { value: PaymentRecipientType.Vendor, label: "Vendor" },
  { value: PaymentRecipientType.Employee, label: "Employee" },
  { value: PaymentRecipientType.Other, label: "Other (Expense / Refund)" },
];

const PAYMENT_METHOD_OPTIONS = [
  { value: ReceiptPaymentMethod.BankTransfer, label: "Bank Transfer" },
  { value: ReceiptPaymentMethod.Cheque, label: "Cheque" },
  { value: ReceiptPaymentMethod.Cash, label: "Cash" },
  { value: ReceiptPaymentMethod.Card, label: "Card" },
  { value: ReceiptPaymentMethod.Other, label: "Other" },
];

export function PaymentListScreen() {
  const { companyUuid } = useCurrentCompany();

  return (
    <div>
      <PageHeader
        title="Payments"
        description="Prepare, approve, and post outgoing disbursements from Active Bank Accounts (Ch.63, PAY-001–PAY-004)."
      />
      <CompanyContextBar />

      {companyUuid && <PaymentsTable companyUuid={companyUuid} />}
    </div>
  );
}

function PaymentsTable({ companyUuid }: { companyUuid: string }) {
  const router = useRouter();
  const paymentsQuery = usePaymentsByCompany(companyUuid);
  const createPayment = useCreatePayment(companyUuid);

  const bankAccountsQuery = useBankAccountsByCompany(companyUuid, BankAccountStatus.Active);
  const accountsQuery = useQuery<AccountResponseDto[], ApiError>({
    queryKey: ["accounting", "accounts", "for-payment-select", companyUuid],
    queryFn: () => accountingService.listAccounts({ companyUuid, status: AccountStatus.Active }),
  });
  const vendorsQuery = useQuery<VendorResponseDto[], ApiError>({
    queryKey: ["purchase", "vendors", "for-payment-select", companyUuid],
    queryFn: () => purchaseService.listVendorsByCompany(companyUuid),
  });

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [paymentNumber, setPaymentNumber] = useState("");
  const [paymentDate, setPaymentDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [bankAccountUuid, setBankAccountUuid] = useState("");
  const [recipientType, setRecipientType] = useState<string>(PaymentRecipientType.Vendor);
  const [vendorUuid, setVendorUuid] = useState("");
  const [counterAccountUuid, setCounterAccountUuid] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<string>(ReceiptPaymentMethod.BankTransfer);
  const [amount, setAmount] = useState("");
  const [allowOverdraft, setAllowOverdraft] = useState(false);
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
  const vendorOptions = useMemo(
    () => (vendorsQuery.data ?? []).map((v) => ({ value: v.uuid, label: v.name })),
    [vendorsQuery.data],
  );

  const filtered = useMemo(() => {
    const items = paymentsQuery.data ?? [];
    const term = search.trim().toLowerCase();
    if (!term) return items;
    return items.filter(
      (p) =>
        p.paymentNumber.toLowerCase().includes(term) ||
        p.recipientType.toLowerCase().includes(term) ||
        p.paymentMethod.toLowerCase().includes(term) ||
        p.status.toLowerCase().includes(term),
    );
  }, [paymentsQuery.data, search]);

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const columns = useMemo(
    () => [
      columnHelper.accessor("paymentNumber", { header: "Payment #" }),
      columnHelper.accessor("status", {
        header: "Status",
        cell: (info) => <StatusBadge status={info.getValue()} />,
      }),
      columnHelper.accessor("recipientType", { header: "Recipient" }),
      columnHelper.accessor("paymentMethod", {
        header: "Method",
        cell: (info) => info.getValue().replace(/_/g, " "),
      }),
      columnHelper.accessor("paymentDate", { header: "Date" }),
      columnHelper.accessor("amount", { header: "Amount" }),
    ],
    [],
  );

  const needsVendor = recipientType === PaymentRecipientType.Vendor;

  return (
    <div>
      <Toolbar>
        <SearchBox
          value={search}
          onChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          placeholder="Search by payment #, recipient, method, or status…"
        />
        <LoadingButton size="sm" isLoading={false} onClick={() => setIsCreateOpen(true)}>
          Prepare Payment
        </LoadingButton>
      </Toolbar>

      <DataTable
        columns={columns}
        data={paged}
        isLoading={paymentsQuery.isLoading}
        isError={paymentsQuery.isError}
        errorMessage={getBankingErrorMessage(paymentsQuery.error)}
        emptyIcon={<CoinsIcon className="h-6 w-6" />}
        emptyTitle={search ? "No Payments match your search" : "No Payments yet"}
        emptyDescription={
          search ? "Try a different search term." : "Prepare a Vendor, Employee, or Expense payment from a Bank Account."
        }
        onRowClick={(p) => router.push(`/payments/${p.uuid}`)}
        getRowKey={(p) => p.uuid}
      />
      <Pagination page={page} pageSize={PAGE_SIZE} totalItems={filtered.length} onPageChange={setPage} />

      <Drawer
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Prepare Payment Voucher"
        description="Payments above $1,000 require approval before posting (PAY-003). Initiators cannot approve their own Payments (PAY-004)."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            createPayment.mutate(
              {
                bankAccountUuid,
                paymentNumber: paymentNumber.trim(),
                paymentDate,
                recipientType: recipientType as PaymentRecipientType,
                vendorUuid: needsVendor ? vendorUuid : null,
                counterAccountUuid,
                paymentMethod: paymentMethod as ReceiptPaymentMethod,
                amount: amount.trim(),
                allowOverdraft,
                referenceNumber: referenceNumber.trim() || null,
                notes: notes.trim() || null,
              },
              {
                onSuccess: (created) => {
                  setIsCreateOpen(false);
                  router.push(`/payments/${created.uuid}`);
                },
              },
            );
          }}
        >
          <ErrorAlert message={getBankingErrorMessage(createPayment.error)} />
          <TextInput
            label="Payment Number"
            placeholder="PAY-2027-001"
            value={paymentNumber}
            onChange={(e) => setPaymentNumber(e.target.value)}
            required
          />
          <TextInput
            label="Payment Date"
            type="date"
            value={paymentDate}
            onChange={(e) => setPaymentDate(e.target.value)}
            required
          />
          <Select
            label="Disbursing Bank Account"
            placeholder="Select Active Bank Account"
            options={bankAccountOptions}
            value={bankAccountUuid}
            onChange={setBankAccountUuid}
          />
          <Select
            label="Recipient Type"
            placeholder="Select recipient type"
            options={RECIPIENT_OPTIONS}
            value={recipientType}
            onChange={setRecipientType}
          />
          {needsVendor && (
            <Select
              label="Vendor"
              placeholder="Select Vendor"
              options={vendorOptions}
              value={vendorUuid}
              onChange={setVendorUuid}
            />
          )}
          <Select
            label="Counter Account (Debit — AP or Expense/Other)"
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
          <label className="flex items-center gap-2 text-xs text-ink-muted light:text-light-ink-muted">
            <input
              type="checkbox"
              checked={allowOverdraft}
              onChange={(e) => setAllowOverdraft(e.target.checked)}
            />
            Allow approved overdraft facility (PAY-001)
          </label>
          <TextInput
            label="Reference Number"
            placeholder="Cheque # or wire ref (optional)"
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
            isLoading={createPayment.isPending}
            disabled={
              !paymentNumber.trim() ||
              !bankAccountUuid ||
              !counterAccountUuid ||
              !amount.trim() ||
              (needsVendor && !vendorUuid)
            }
            loadingLabel="Preparing…"
            className="w-full"
          >
            Create Draft Payment
          </LoadingButton>
        </form>
      </Drawer>
    </div>
  );
}
