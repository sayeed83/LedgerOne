"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { createColumnHelper } from "@tanstack/react-table";
import {
  AccountStatus,
  InvoiceStatus,
  PaymentMethod,
  type AccountResponseDto,
  type CollectionResponseDto,
  type CurrencyResponseDto,
  type CustomerResponseDto,
} from "@ledgerone/shared-types";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CoinsIcon,
  Drawer,
  ErrorAlert,
  LoadingButton,
  Select,
  TextInput,
} from "@ledgerone/ui";
import * as accountingService from "@/services/accounting.service";
import * as salesService from "@/services/sales.service";
import type { ApiError } from "@/services/api-client";
import { PageHeader } from "@/components/ui/PageHeader";
import { Toolbar } from "@/components/ui/Toolbar";
import { SearchBox } from "@/components/ui/SearchBox";
import { Pagination } from "@/components/ui/Pagination";
import { DataTable } from "@/components/data/DataTable";
import { useCurrentCompany } from "@/hooks/use-current-company";
import { CompanyContextBar } from "../components/CompanyContextBar";
import { useArAging, useCollectionsByCompany, useCreateCollection } from "../hooks/use-collections";
import { useInvoicesByCompany } from "../hooks/use-invoices";
import { getSalesErrorMessage } from "../utils/sales-error-messages";

const PAGE_SIZE = 10;
const columnHelper = createColumnHelper<CollectionResponseDto>();

const PAYMENT_METHOD_OPTIONS = [
  { value: PaymentMethod.BankTransfer, label: "Bank Transfer" },
  { value: PaymentMethod.Cash, label: "Cash" },
  { value: PaymentMethod.Cheque, label: "Cheque" },
  { value: PaymentMethod.Card, label: "Card" },
  { value: PaymentMethod.Other, label: "Other" },
];

export function CollectionListScreen() {
  const { companyUuid } = useCurrentCompany();

  return (
    <div>
      <PageHeader
        title="Collections"
        description="Record Customer payments, allocate against Invoices, manage on-account credits, and monitor AR Aging (Ch.53)."
      />
      <CompanyContextBar />

      {companyUuid && <CollectionsContent companyUuid={companyUuid} />}
    </div>
  );
}

function CollectionsContent({ companyUuid }: { companyUuid: string }) {
  const router = useRouter();
  const today = new Date().toISOString().slice(0, 10);

  const collectionsQuery = useCollectionsByCompany(companyUuid);
  const agingQuery = useArAging(companyUuid, today);
  const customersQuery = useQuery<CustomerResponseDto[], ApiError>({
    queryKey: ["sales", "customers", "for-select", companyUuid],
    queryFn: () => salesService.listCustomersByCompany(companyUuid),
  });
  const currenciesQuery = useQuery<CurrencyResponseDto[], ApiError>({
    queryKey: ["accounting", "currencies", "for-select"],
    queryFn: () => accountingService.listCurrencies(),
  });
  const accountsQuery = useQuery<AccountResponseDto[], ApiError>({
    queryKey: ["accounting", "accounts", "for-select", companyUuid],
    queryFn: () => accountingService.listAccounts({ companyUuid, status: AccountStatus.Active }),
  });
  const invoicesQuery = useInvoicesByCompany(companyUuid);
  const createCollection = useCreateCollection(companyUuid);

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const [customerUuid, setCustomerUuid] = useState("");
  const [collectionNumber, setCollectionNumber] = useState("");
  const [currencyUuid, setCurrencyUuid] = useState("");
  const [collectionDate, setCollectionDate] = useState(today);
  const [paymentMethod, setPaymentMethod] = useState<string>(PaymentMethod.BankTransfer);
  const [totalAmount, setTotalAmount] = useState("");
  const [referenceNumber, setReferenceNumber] = useState("");
  const [cashOrBankAccountUuid, setCashOrBankAccountUuid] = useState("");
  const [receivableAccountUuid, setReceivableAccountUuid] = useState("");
  const [invoiceUuid, setInvoiceUuid] = useState("");
  const [allocatedAmount, setAllocatedAmount] = useState("");

  const customerOptions = useMemo(
    () => (customersQuery.data ?? []).map((c) => ({ value: c.uuid, label: c.name })),
    [customersQuery.data],
  );
  const currencyOptions = useMemo(
    () => (currenciesQuery.data ?? []).map((c) => ({ value: c.uuid, label: `${c.isoCode} — ${c.name}` })),
    [currenciesQuery.data],
  );
  const accountOptions = useMemo(
    () =>
      (accountsQuery.data ?? [])
        .filter((a) => a.isPostingAccount)
        .map((a) => ({ value: a.uuid, label: `${a.code} — ${a.name}` })),
    [accountsQuery.data],
  );
  const eligibleInvoiceOptions = useMemo(
    () =>
      (invoicesQuery.data ?? [])
        .filter((i) => i.status === InvoiceStatus.Posted || i.status === InvoiceStatus.PartiallyPaid)
        .map((i) => {
          const remaining = (Number(i.totalAmount) - Number(i.paidAmount) - Number(i.creditedAmount)).toFixed(4);
          return { value: i.uuid, label: `${i.invoiceNumber} (due ${remaining})` };
        }),
    [invoicesQuery.data],
  );

  const filtered = useMemo(() => {
    const items = collectionsQuery.data ?? [];
    const term = search.trim().toLowerCase();
    if (!term) return items;
    return items.filter(
      (c) =>
        c.collectionNumber.toLowerCase().includes(term) ||
        c.paymentMethod.toLowerCase().includes(term) ||
        (c.referenceNumber ?? "").toLowerCase().includes(term),
    );
  }, [collectionsQuery.data, search]);

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const columns = useMemo(
    () => [
      columnHelper.accessor("collectionNumber", { header: "Collection #" }),
      columnHelper.accessor("collectionDate", { header: "Date" }),
      columnHelper.accessor("paymentMethod", {
        header: "Method",
        cell: (info) => info.getValue().replace(/_/g, " "),
      }),
      columnHelper.accessor("totalAmount", { header: "Received" }),
      columnHelper.accessor("allocatedAmount", { header: "Allocated" }),
      columnHelper.accessor("unallocatedAmount", { header: "On-Account" }),
      columnHelper.accessor("referenceNumber", {
        header: "Reference",
        cell: (info) => info.getValue() ?? "—",
      }),
    ],
    [],
  );

  const aging = agingQuery.data;

  return (
    <div className="flex flex-col gap-6">
      {aging && (
        <Card>
          <CardHeader>
            <CardTitle>Accounts Receivable Aging (as of {aging.asOfDate})</CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <dl className="grid grid-cols-2 gap-4 sm:grid-cols-6">
              <Bucket label="Current" value={aging.current} />
              <Bucket label="1–30 Days" value={aging.days1To30} />
              <Bucket label="31–60 Days" value={aging.days31To60} />
              <Bucket label="61–90 Days" value={aging.days61To90} />
              <Bucket label="90+ Days" value={aging.days90Plus} />
              <Bucket label="Total AR" value={aging.totalOutstanding} />
            </dl>
          </CardContent>
        </Card>
      )}

      <div>
        <Toolbar>
          <SearchBox
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(1);
            }}
            placeholder="Search by collection #, method, or reference…"
          />
          <LoadingButton size="sm" isLoading={false} onClick={() => setIsCreateOpen(true)}>
            Record Collection
          </LoadingButton>
        </Toolbar>

        <DataTable
          columns={columns}
          data={paged}
          isLoading={collectionsQuery.isLoading}
          isError={collectionsQuery.isError}
          errorMessage={getSalesErrorMessage(collectionsQuery.error)}
          emptyIcon={<CoinsIcon className="h-6 w-6" />}
          emptyTitle={search ? "No Collections match your search" : "No Collections yet"}
          emptyDescription={search ? "Try a different search term." : "Record a Customer payment to settle Invoices."}
          onRowClick={(col) => router.push(`/collections/${col.uuid}`)}
          getRowKey={(col) => col.uuid}
        />
        <Pagination page={page} pageSize={PAGE_SIZE} totalItems={filtered.length} onPageChange={setPage} />
      </div>

      <Drawer
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Record Customer Collection"
        description="Posts Debit Cash/Bank, Credit AR (§53.14). Unallocated remainder is held as on-account credit (COL-003)."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            const allocations =
              invoiceUuid && Number(allocatedAmount) > 0
                ? [{ invoiceUuid, allocatedAmount: allocatedAmount.trim() }]
                : [];
            createCollection.mutate(
              {
                companyUuid,
                customerUuid,
                collectionNumber: collectionNumber.trim(),
                currencyUuid,
                collectionDate,
                paymentMethod: paymentMethod as PaymentMethod,
                totalAmount: totalAmount.trim(),
                referenceNumber: referenceNumber.trim() || null,
                cashOrBankAccountUuid,
                receivableAccountUuid,
                allocations,
              },
              {
                onSuccess: (created) => {
                  setIsCreateOpen(false);
                  router.push(`/collections/${created.uuid}`);
                },
              },
            );
          }}
        >
          <ErrorAlert message={getSalesErrorMessage(createCollection.error)} />
          <TextInput
            label="Collection Number"
            placeholder="COL-2027-001"
            value={collectionNumber}
            onChange={(e) => setCollectionNumber(e.target.value)}
            required
          />
          <Select
            label="Customer"
            placeholder="Select Customer"
            options={customerOptions}
            value={customerUuid}
            onChange={setCustomerUuid}
          />
          <Select
            label="Currency"
            placeholder="Select Currency"
            options={currencyOptions}
            value={currencyUuid}
            onChange={setCurrencyUuid}
          />
          <TextInput
            label="Collection Date"
            type="date"
            value={collectionDate}
            onChange={(e) => setCollectionDate(e.target.value)}
            required
          />
          <Select
            label="Payment Method"
            placeholder="Select method"
            options={PAYMENT_METHOD_OPTIONS}
            value={paymentMethod}
            onChange={setPaymentMethod}
          />
          <TextInput
            label="Total Amount Received"
            value={totalAmount}
            onChange={(e) => setTotalAmount(e.target.value)}
            required
          />
          <TextInput
            label="Reference Number (optional)"
            value={referenceNumber}
            onChange={(e) => setReferenceNumber(e.target.value)}
          />
          <Select
            label="Cash / Bank Account (Debit)"
            placeholder="Select Cash or Bank account"
            options={accountOptions}
            value={cashOrBankAccountUuid}
            onChange={setCashOrBankAccountUuid}
          />
          <Select
            label="Accounts Receivable Account (Credit)"
            placeholder="Select AR account"
            options={accountOptions}
            value={receivableAccountUuid}
            onChange={setReceivableAccountUuid}
          />
          <Select
            label="Initial Invoice Allocation (optional)"
            placeholder="Leave blank for on-account credit"
            options={eligibleInvoiceOptions}
            value={invoiceUuid}
            onChange={setInvoiceUuid}
          />
          {invoiceUuid && (
            <TextInput
              label="Allocated Amount"
              value={allocatedAmount}
              onChange={(e) => setAllocatedAmount(e.target.value)}
              required
            />
          )}
          <LoadingButton
            type="submit"
            isLoading={createCollection.isPending}
            disabled={
              !collectionNumber.trim() ||
              !customerUuid ||
              !currencyUuid ||
              !totalAmount.trim() ||
              !cashOrBankAccountUuid ||
              !receivableAccountUuid
            }
            loadingLabel="Recording…"
            className="w-full"
          >
            Record Collection &amp; Post JE
          </LoadingButton>
        </form>
      </Drawer>
    </div>
  );
}

function Bucket({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium uppercase tracking-wide text-ink-muted light:text-light-ink-muted">{label}</dt>
      <dd className="mt-1 text-base font-semibold text-ink light:text-light-ink">{value}</dd>
    </div>
  );
}
