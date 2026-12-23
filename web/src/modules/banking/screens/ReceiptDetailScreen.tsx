"use client";

import { useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  ReceiptStatus,
  type AccountResponseDto,
  type CurrencyResponseDto,
} from "@ledgerone/shared-types";
import {
  Alert,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CoinsIcon,
  ErrorAlert,
  LoadingButton,
  Skeleton,
} from "@ledgerone/ui";
import * as accountingService from "@/services/accounting.service";
import type { ApiError } from "@/services/api-client";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { usePostReceipt, useReceipt } from "../hooks/use-receipts";
import { getBankingErrorMessage } from "../utils/banking-error-messages";

export function ReceiptDetailScreen() {
  const router = useRouter();
  const params = useParams<{ receiptUuid: string }>();
  const receiptUuid = params.receiptUuid;

  const receiptQuery = useReceipt(receiptUuid);
  const companyUuid = receiptQuery.data?.companyUuid ?? "";

  const currenciesQuery = useQuery<CurrencyResponseDto[], ApiError>({
    queryKey: ["accounting", "currencies", "for-select"],
    queryFn: () => accountingService.listCurrencies(),
  });
  const accountsQuery = useQuery<AccountResponseDto[], ApiError>({
    queryKey: ["accounting", "accounts", "for-select", companyUuid],
    queryFn: () => accountingService.listAccounts({ companyUuid }),
    enabled: Boolean(companyUuid),
  });

  const postReceipt = usePostReceipt(companyUuid, receiptUuid);

  const currencyLabel = useMemo(() => {
    const uuid = receiptQuery.data?.currencyUuid;
    if (!uuid) return "—";
    const match = (currenciesQuery.data ?? []).find((c) => c.uuid === uuid);
    return match ? `${match.isoCode} — ${match.name}` : uuid;
  }, [currenciesQuery.data, receiptQuery.data?.currencyUuid]);

  const counterAccountLabel = useMemo(() => {
    const uuid = receiptQuery.data?.counterAccountUuid;
    if (!uuid) return "—";
    const match = (accountsQuery.data ?? []).find((a) => a.uuid === uuid);
    return match ? `${match.code} — ${match.name}` : uuid;
  }, [accountsQuery.data, receiptQuery.data?.counterAccountUuid]);

  const receipt = receiptQuery.data;

  return (
    <div>
      <PageHeader
        title="Receipt"
        description="Receipt Voucher details and Journal Entry posting (Ch.62, RCP-003)."
        actions={
          <LoadingButton variant="ghost" size="sm" isLoading={false} onClick={() => router.push("/receipts")}>
            Back to Receipts
          </LoadingButton>
        }
      />

      {receiptQuery.isLoading && (
        <Card>
          <CardContent className="pt-6">
            <Skeleton variant="text" className="w-1/3" />
          </CardContent>
        </Card>
      )}

      {receiptQuery.isError && (
        <Alert
          variant="error"
          message={getBankingErrorMessage(receiptQuery.error) ?? "Failed to load Receipt."}
        />
      )}

      {receipt && (
        <div className="flex flex-col gap-6">
          <ErrorAlert message={getBankingErrorMessage(postReceipt.error)} />

          <Card>
            <CardHeader className="flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-500/15 text-primary-400">
                  <CoinsIcon className="h-5 w-5" />
                </span>
                <CardTitle>{receipt.receiptNumber}</CardTitle>
                <StatusBadge status={receipt.status} />
              </div>
              <div className="flex items-center gap-2">
                {receipt.status === ReceiptStatus.Draft && (
                  <LoadingButton
                    size="sm"
                    isLoading={postReceipt.isPending}
                    loadingLabel="Posting…"
                    onClick={() => postReceipt.mutate()}
                  >
                    Post Receipt
                  </LoadingButton>
                )}
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 pt-4">
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Field label="Source Type" value={receipt.sourceType} />
                <Field label="Payment Method" value={receipt.paymentMethod.replace(/_/g, " ")} />
                <Field label="Receipt Date" value={receipt.receiptDate} />
                <Field label="Currency" value={currencyLabel} />
                <Field label="Amount" value={receipt.amount} />
                <Field label="Counter Account (Credit)" value={counterAccountLabel} />
                <Field label="Reference #" value={receipt.referenceNumber ?? "—"} />
                <Field label="Journal Entry" value={receipt.journalEntryUuid ?? "Not posted yet"} />
                <Field label="Posted At" value={receipt.postedAt ? receipt.postedAt.slice(0, 10) : "Draft"} />
              </dl>
              {receipt.notes && <Field label="Notes" value={receipt.notes} />}
            </CardContent>
          </Card>

          {receipt.allocations.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Invoice Allocations</CardTitle>
              </CardHeader>
              <CardContent className="pt-4">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-surface-border light:border-light-surface-border text-xs uppercase tracking-wide text-ink-muted light:text-light-ink-muted">
                        <th className="py-2 pr-4">Invoice UUID</th>
                        <th className="py-2">Allocated Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {receipt.allocations.map((alloc) => (
                        <tr
                          key={alloc.uuid}
                          className="border-b border-surface-border/60 light:border-light-surface-border/60 last:border-b-0"
                        >
                          <td className="py-3 pr-4">{alloc.invoiceUuid}</td>
                          <td className="py-3 font-medium">{alloc.allocatedAmount}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}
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
