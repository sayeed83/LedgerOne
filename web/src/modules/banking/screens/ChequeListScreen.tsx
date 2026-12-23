"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createColumnHelper } from "@tanstack/react-table";
import { ChequeDirection, type ChequeResponseDto } from "@ledgerone/shared-types";
import { BookOpenIcon, Drawer, ErrorAlert, LoadingButton, Select, TextInput } from "@ledgerone/ui";
import { PageHeader } from "@/components/ui/PageHeader";
import { Toolbar } from "@/components/ui/Toolbar";
import { SearchBox } from "@/components/ui/SearchBox";
import { Pagination } from "@/components/ui/Pagination";
import { DataTable } from "@/components/data/DataTable";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useCurrentCompany } from "@/hooks/use-current-company";
import { CompanyContextBar } from "@/modules/sales/components/CompanyContextBar";
import { useChequesByCompany, useCreateCheque } from "../hooks/use-cheques";
import { usePaymentsByCompany } from "../hooks/use-payments";
import { useReceiptsByCompany } from "../hooks/use-receipts";
import { getBankingErrorMessage } from "../utils/banking-error-messages";

const PAGE_SIZE = 10;
const columnHelper = createColumnHelper<ChequeResponseDto>();

const DIRECTION_OPTIONS = [
  { value: ChequeDirection.Incoming, label: "Incoming (Receipt)" },
  { value: ChequeDirection.Outgoing, label: "Outgoing (Payment)" },
];

export function ChequeListScreen() {
  const { companyUuid } = useCurrentCompany();

  return (
    <div>
      <PageHeader
        title="Cheques"
        description="Track issued, cleared, bounced, and cancelled cheques linked to Receipts and Payments (Ch.65, CHQ-001–CHQ-003)."
      />
      <CompanyContextBar />

      {companyUuid && <ChequesTable companyUuid={companyUuid} />}
    </div>
  );
}

function ChequesTable({ companyUuid }: { companyUuid: string }) {
  const router = useRouter();
  const chequesQuery = useChequesByCompany(companyUuid);
  const createCheque = useCreateCheque(companyUuid);
  const receiptsQuery = useReceiptsByCompany(companyUuid);
  const paymentsQuery = usePaymentsByCompany(companyUuid);

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [direction, setDirection] = useState<string>(ChequeDirection.Incoming);
  const [receiptUuid, setReceiptUuid] = useState("");
  const [paymentUuid, setPaymentUuid] = useState("");
  const [chequeNumber, setChequeNumber] = useState("");
  const [issueDate, setIssueDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [expectedClearDate, setExpectedClearDate] = useState("");
  const [notes, setNotes] = useState("");

  const receiptOptions = useMemo(
    () => (receiptsQuery.data ?? []).map((r) => ({ value: r.uuid, label: `${r.receiptNumber} (${r.amount})` })),
    [receiptsQuery.data],
  );
  const paymentOptions = useMemo(
    () => (paymentsQuery.data ?? []).map((p) => ({ value: p.uuid, label: `${p.paymentNumber} (${p.amount})` })),
    [paymentsQuery.data],
  );

  const filtered = useMemo(() => {
    const items = chequesQuery.data ?? [];
    const term = search.trim().toLowerCase();
    if (!term) return items;
    return items.filter(
      (c) =>
        c.chequeNumber.toLowerCase().includes(term) ||
        c.direction.toLowerCase().includes(term) ||
        c.status.toLowerCase().includes(term),
    );
  }, [chequesQuery.data, search]);

  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const columns = useMemo(
    () => [
      columnHelper.accessor("chequeNumber", { header: "Cheque #" }),
      columnHelper.accessor("status", {
        header: "Status",
        cell: (info) => <StatusBadge status={info.getValue()} />,
      }),
      columnHelper.accessor("direction", { header: "Direction" }),
      columnHelper.accessor("issueDate", { header: "Issue Date" }),
      columnHelper.accessor("expectedClearDate", {
        header: "Expected Clear",
        cell: (info) => info.getValue() ?? "—",
      }),
      columnHelper.accessor("amount", { header: "Amount" }),
    ],
    [],
  );

  const isIncoming = direction === ChequeDirection.Incoming;

  return (
    <div>
      <Toolbar>
        <SearchBox
          value={search}
          onChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          placeholder="Search by cheque #, direction, or status…"
        />
        <LoadingButton size="sm" isLoading={false} onClick={() => setIsCreateOpen(true)}>
          Register Cheque
        </LoadingButton>
      </Toolbar>

      <DataTable
        columns={columns}
        data={paged}
        isLoading={chequesQuery.isLoading}
        isError={chequesQuery.isError}
        errorMessage={getBankingErrorMessage(chequesQuery.error)}
        emptyIcon={<BookOpenIcon className="h-6 w-6" />}
        emptyTitle={search ? "No Cheques match your search" : "No Cheques yet"}
        emptyDescription={
          search ? "Try a different search term." : "Register a cheque linked to an existing Receipt or Payment."
        }
        onRowClick={(c) => router.push(`/cheques/${c.uuid}`)}
        getRowKey={(c) => c.uuid}
      />
      <Pagination page={page} pageSize={PAGE_SIZE} totalItems={filtered.length} onPageChange={setPage} />

      <Drawer
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Register Cheque"
        description="Links 1:1 to a Receipt or Payment (CHQ-001). Cheque number must be unique per Bank Account (Ch.65.8)."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            createCheque.mutate(
              {
                receiptUuid: isIncoming ? receiptUuid : null,
                paymentUuid: isIncoming ? null : paymentUuid,
                chequeNumber: chequeNumber.trim(),
                issueDate,
                expectedClearDate: expectedClearDate || null,
                notes: notes.trim() || null,
              },
              {
                onSuccess: (created) => {
                  setIsCreateOpen(false);
                  router.push(`/cheques/${created.uuid}`);
                },
              },
            );
          }}
        >
          <ErrorAlert message={getBankingErrorMessage(createCheque.error)} />
          <Select
            label="Direction"
            placeholder="Select direction"
            options={DIRECTION_OPTIONS}
            value={direction}
            onChange={setDirection}
          />
          {isIncoming ? (
            <Select
              label="Linked Receipt"
              placeholder="Select Receipt"
              options={receiptOptions}
              value={receiptUuid}
              onChange={setReceiptUuid}
            />
          ) : (
            <Select
              label="Linked Payment"
              placeholder="Select Payment"
              options={paymentOptions}
              value={paymentUuid}
              onChange={setPaymentUuid}
            />
          )}
          <TextInput
            label="Cheque Number"
            placeholder="CHQ-000101"
            value={chequeNumber}
            onChange={(e) => setChequeNumber(e.target.value)}
            required
          />
          <TextInput
            label="Issue Date"
            type="date"
            value={issueDate}
            onChange={(e) => setIssueDate(e.target.value)}
            required
          />
          <TextInput
            label="Expected Clear Date (optional, post-dated)"
            type="date"
            value={expectedClearDate}
            onChange={(e) => setExpectedClearDate(e.target.value)}
          />
          <TextInput
            label="Notes"
            placeholder="Optional"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
          <LoadingButton
            type="submit"
            isLoading={createCheque.isPending}
            disabled={!chequeNumber.trim() || (isIncoming ? !receiptUuid : !paymentUuid)}
            loadingLabel="Registering…"
            className="w-full"
          >
            Register Cheque
          </LoadingButton>
        </form>
      </Drawer>
    </div>
  );
}
