"use client";

import { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { InvoiceStatus, type CurrencyResponseDto } from "@ledgerone/shared-types";
import {
  Alert,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CoinsIcon,
  Drawer,
  ErrorAlert,
  LoadingButton,
  Select,
  Skeleton,
  TextInput,
} from "@ledgerone/ui";
import * as accountingService from "@/services/accounting.service";
import type { ApiError } from "@/services/api-client";
import { PageHeader } from "@/components/ui/PageHeader";
import { useAllocateCollection, useCollection } from "../hooks/use-collections";
import { useInvoicesByCompany } from "../hooks/use-invoices";
import { getSalesErrorMessage } from "../utils/sales-error-messages";

export function CollectionDetailScreen() {
  const router = useRouter();
  const params = useParams<{ collectionUuid: string }>();
  const collectionUuid = params.collectionUuid;

  const collectionQuery = useCollection(collectionUuid);
  const companyUuid = collectionQuery.data?.companyUuid ?? "";

  const currenciesQuery = useQuery<CurrencyResponseDto[], ApiError>({
    queryKey: ["accounting", "currencies", "for-select"],
    queryFn: () => accountingService.listCurrencies(),
  });
  const invoicesQuery = useInvoicesByCompany(companyUuid || null);
  const allocateCollection = useAllocateCollection(collectionUuid);

  const [isAllocateOpen, setIsAllocateOpen] = useState(false);
  const [invoiceUuid, setInvoiceUuid] = useState("");
  const [allocatedAmount, setAllocatedAmount] = useState("");

  const currencyLabel = useMemo(() => {
    const uuid = collectionQuery.data?.currencyUuid;
    if (!uuid) return "—";
    const match = (currenciesQuery.data ?? []).find((c) => c.uuid === uuid);
    return match ? `${match.isoCode} — ${match.name}` : uuid;
  }, [currenciesQuery.data, collectionQuery.data?.currencyUuid]);

  const invoiceOptions = useMemo(
    () =>
      (invoicesQuery.data ?? [])
        .filter((i) => i.status === InvoiceStatus.Posted || i.status === InvoiceStatus.PartiallyPaid)
        .map((i) => {
          const remaining = (Number(i.totalAmount) - Number(i.paidAmount) - Number(i.creditedAmount)).toFixed(4);
          return { value: i.uuid, label: `${i.invoiceNumber} (due ${remaining})` };
        }),
    [invoicesQuery.data],
  );

  const collection = collectionQuery.data;
  const hasUnallocated = collection ? Number(collection.unallocatedAmount) > 0 : false;

  return (
    <div>
      <PageHeader
        title="Collection"
        description="Customer payment receipt details, Invoice allocations, and on-account credit balance (Ch.53)."
        actions={
          <LoadingButton variant="ghost" size="sm" isLoading={false} onClick={() => router.push("/collections")}>
            Back to Collections
          </LoadingButton>
        }
      />

      {collectionQuery.isLoading && (
        <Card>
          <CardContent className="pt-6">
            <Skeleton variant="text" className="w-1/3" />
          </CardContent>
        </Card>
      )}

      {collectionQuery.isError && (
        <Alert
          variant="error"
          message={getSalesErrorMessage(collectionQuery.error) ?? "Failed to load Collection."}
        />
      )}

      {collection && (
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader className="flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-500/15 text-primary-400">
                  <CoinsIcon className="h-5 w-5" />
                </span>
                <CardTitle>{collection.collectionNumber}</CardTitle>
              </div>
              {hasUnallocated && (
                <LoadingButton
                  size="sm"
                  isLoading={false}
                  onClick={() => {
                    setAllocatedAmount(collection.unallocatedAmount);
                    setIsAllocateOpen(true);
                  }}
                >
                  Allocate On-Account Credit
                </LoadingButton>
              )}
            </CardHeader>
            <CardContent className="flex flex-col gap-4 pt-4">
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                <Field label="Date" value={collection.collectionDate} />
                <Field label="Method" value={collection.paymentMethod.replace(/_/g, " ")} />
                <Field label="Currency" value={currencyLabel} />
                <Field label="Journal Entry" value={collection.journalEntryUuid ?? "—"} />
                <Field label="Total Received" value={collection.totalAmount} />
                <Field label="Allocated" value={collection.allocatedAmount} />
                <Field label="On-Account Credit" value={collection.unallocatedAmount} />
                <Field label="Reference" value={collection.referenceNumber ?? "—"} />
              </dl>
              {collection.notes && <Field label="Notes" value={collection.notes} />}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Invoice Allocations</CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
              {collection.allocations.length === 0 ? (
                <p className="text-sm text-ink-muted light:text-light-ink-muted">
                  No allocations yet — full amount is held as on-account credit (COL-003).
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-surface-border light:border-light-surface-border text-xs uppercase tracking-wide text-ink-muted light:text-light-ink-muted">
                        <th className="py-2 pr-4">Allocation ID</th>
                        <th className="py-2 pr-4">Allocated Amount</th>
                        <th className="py-2">Allocated At</th>
                      </tr>
                    </thead>
                    <tbody>
                      {collection.allocations.map((alloc) => (
                        <tr
                          key={alloc.uuid}
                          className="border-b border-surface-border/60 light:border-light-surface-border/60 last:border-b-0"
                        >
                          <td className="py-3 pr-4 font-mono text-xs">{alloc.uuid}</td>
                          <td className="py-3 pr-4 font-medium">{alloc.allocatedAmount}</td>
                          <td className="py-3">{alloc.allocatedAt.slice(0, 10)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      <Drawer
        isOpen={isAllocateOpen}
        onClose={() => setIsAllocateOpen(false)}
        title="Allocate On-Account Credit"
        description={`Available credit: ${collection?.unallocatedAmount ?? "0.0000"} (COL-001–COL-003).`}
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            allocateCollection.mutate(
              { allocations: [{ invoiceUuid, allocatedAmount: allocatedAmount.trim() }] },
              {
                onSuccess: () => {
                  setIsAllocateOpen(false);
                  setInvoiceUuid("");
                  setAllocatedAmount("");
                },
              },
            );
          }}
        >
          <ErrorAlert message={getSalesErrorMessage(allocateCollection.error)} />
          <Select
            label="Invoice"
            placeholder="Select outstanding Invoice"
            options={invoiceOptions}
            value={invoiceUuid}
            onChange={setInvoiceUuid}
          />
          <TextInput
            label="Amount to Allocate"
            value={allocatedAmount}
            onChange={(e) => setAllocatedAmount(e.target.value)}
            required
          />
          <LoadingButton
            type="submit"
            isLoading={allocateCollection.isPending}
            disabled={!invoiceUuid || !allocatedAmount.trim()}
            loadingLabel="Allocating…"
            className="w-full"
          >
            Allocate to Invoice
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
