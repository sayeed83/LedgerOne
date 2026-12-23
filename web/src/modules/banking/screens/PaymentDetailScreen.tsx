"use client";

import { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  PaymentStatus,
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
  Drawer,
  ErrorAlert,
  LoadingButton,
  Skeleton,
  TextInput,
} from "@ledgerone/ui";
import * as accountingService from "@/services/accounting.service";
import type { ApiError } from "@/services/api-client";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import {
  useApprovePayment,
  usePayment,
  usePostPayment,
  useRejectPayment,
  useSubmitPayment,
} from "../hooks/use-payments";
import { getBankingErrorMessage } from "../utils/banking-error-messages";

export function PaymentDetailScreen() {
  const router = useRouter();
  const params = useParams<{ paymentUuid: string }>();
  const paymentUuid = params.paymentUuid;

  const paymentQuery = usePayment(paymentUuid);
  const companyUuid = paymentQuery.data?.companyUuid ?? "";

  const currenciesQuery = useQuery<CurrencyResponseDto[], ApiError>({
    queryKey: ["accounting", "currencies", "for-select"],
    queryFn: () => accountingService.listCurrencies(),
  });
  const accountsQuery = useQuery<AccountResponseDto[], ApiError>({
    queryKey: ["accounting", "accounts", "for-select", companyUuid],
    queryFn: () => accountingService.listAccounts({ companyUuid }),
    enabled: Boolean(companyUuid),
  });

  const submitPayment = useSubmitPayment(companyUuid, paymentUuid);
  const approvePayment = useApprovePayment(companyUuid, paymentUuid);
  const rejectPayment = useRejectPayment(companyUuid, paymentUuid);
  const postPayment = usePostPayment(companyUuid, paymentUuid);

  const [isRejectOpen, setIsRejectOpen] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");

  const currencyLabel = useMemo(() => {
    const uuid = paymentQuery.data?.currencyUuid;
    if (!uuid) return "—";
    const match = (currenciesQuery.data ?? []).find((c) => c.uuid === uuid);
    return match ? `${match.isoCode} — ${match.name}` : uuid;
  }, [currenciesQuery.data, paymentQuery.data?.currencyUuid]);

  const counterAccountLabel = useMemo(() => {
    const uuid = paymentQuery.data?.counterAccountUuid;
    if (!uuid) return "—";
    const match = (accountsQuery.data ?? []).find((a) => a.uuid === uuid);
    return match ? `${match.code} — ${match.name}` : uuid;
  }, [accountsQuery.data, paymentQuery.data?.counterAccountUuid]);

  const payment = paymentQuery.data;
  const actionError = submitPayment.error ?? approvePayment.error ?? postPayment.error;

  return (
    <div>
      <PageHeader
        title="Payment"
        description="Threshold approval workflow (PAY-003/PAY-004) and disbursement Journal Entry posting (Ch.63)."
        actions={
          <LoadingButton variant="ghost" size="sm" isLoading={false} onClick={() => router.push("/payments")}>
            Back to Payments
          </LoadingButton>
        }
      />

      {paymentQuery.isLoading && (
        <Card>
          <CardContent className="pt-6">
            <Skeleton variant="text" className="w-1/3" />
          </CardContent>
        </Card>
      )}

      {paymentQuery.isError && (
        <Alert
          variant="error"
          message={getBankingErrorMessage(paymentQuery.error) ?? "Failed to load Payment."}
        />
      )}

      {payment && (
        <div className="flex flex-col gap-6">
          <ErrorAlert message={getBankingErrorMessage(actionError)} />
          {payment.rejectionReason && (
            <Alert variant="error" message={`Rejection Reason: ${payment.rejectionReason}`} />
          )}

          <Card>
            <CardHeader className="flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-500/15 text-primary-400">
                  <CoinsIcon className="h-5 w-5" />
                </span>
                <CardTitle>{payment.paymentNumber}</CardTitle>
                <StatusBadge status={payment.status} />
              </div>
              <div className="flex items-center gap-2">
                {payment.status === PaymentStatus.Draft && payment.requiresApproval && (
                  <LoadingButton
                    size="sm"
                    isLoading={submitPayment.isPending}
                    loadingLabel="Submitting…"
                    onClick={() => submitPayment.mutate()}
                  >
                    Submit for Approval
                  </LoadingButton>
                )}
                {payment.status === PaymentStatus.Draft && !payment.requiresApproval && (
                  <LoadingButton
                    size="sm"
                    isLoading={postPayment.isPending}
                    loadingLabel="Posting…"
                    onClick={() => postPayment.mutate()}
                  >
                    Post Payment
                  </LoadingButton>
                )}
                {payment.status === PaymentStatus.PendingApproval && (
                  <>
                    <LoadingButton
                      size="sm"
                      isLoading={approvePayment.isPending}
                      loadingLabel="Approving…"
                      onClick={() => approvePayment.mutate()}
                    >
                      Approve
                    </LoadingButton>
                    <LoadingButton
                      variant="ghost"
                      size="sm"
                      isLoading={false}
                      onClick={() => setIsRejectOpen(true)}
                    >
                      Reject
                    </LoadingButton>
                  </>
                )}
                {payment.status === PaymentStatus.Approved && (
                  <LoadingButton
                    size="sm"
                    isLoading={postPayment.isPending}
                    loadingLabel="Posting…"
                    onClick={() => postPayment.mutate()}
                  >
                    Post Payment
                  </LoadingButton>
                )}
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 pt-4">
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Field label="Recipient Type" value={payment.recipientType} />
                <Field label="Payment Method" value={payment.paymentMethod.replace(/_/g, " ")} />
                <Field label="Payment Date" value={payment.paymentDate} />
                <Field label="Currency" value={currencyLabel} />
                <Field label="Amount" value={payment.amount} />
                <Field label="Counter Account (Debit)" value={counterAccountLabel} />
                <Field label="Approval Required" value={payment.requiresApproval ? "Yes (PAY-003)" : "No"} />
                <Field label="Overdraft Allowed" value={payment.allowOverdraft ? "Yes" : "No"} />
                <Field label="Reference #" value={payment.referenceNumber ?? "—"} />
                <Field label="Journal Entry" value={payment.journalEntryUuid ?? "Not posted yet"} />
                <Field label="Posted At" value={payment.postedAt ? payment.postedAt.slice(0, 10) : "—"} />
              </dl>
              {payment.notes && <Field label="Notes" value={payment.notes} />}
            </CardContent>
          </Card>

          {payment.allocations.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Purchase Invoice Allocations</CardTitle>
              </CardHeader>
              <CardContent className="pt-4">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-surface-border light:border-light-surface-border text-xs uppercase tracking-wide text-ink-muted light:text-light-ink-muted">
                        <th className="py-2 pr-4">Purchase Invoice UUID</th>
                        <th className="py-2">Allocated Amount</th>
                      </tr>
                    </thead>
                    <tbody>
                      {payment.allocations.map((alloc) => (
                        <tr
                          key={alloc.uuid}
                          className="border-b border-surface-border/60 light:border-light-surface-border/60 last:border-b-0"
                        >
                          <td className="py-3 pr-4">{alloc.purchaseInvoiceUuid}</td>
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

      <Drawer
        isOpen={isRejectOpen}
        onClose={() => setIsRejectOpen(false)}
        title="Reject Payment"
        description="Provide an optional reason for rejecting this Payment (PAY-004 prevents self-rejection)."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            rejectPayment.mutate(rejectionReason.trim() || undefined, {
              onSuccess: () => setIsRejectOpen(false),
            });
          }}
        >
          <ErrorAlert message={getBankingErrorMessage(rejectPayment.error)} />
          <TextInput
            label="Rejection Reason"
            placeholder="Optional explanation"
            value={rejectionReason}
            onChange={(e) => setRejectionReason(e.target.value)}
          />
          <LoadingButton
            type="submit"
            isLoading={rejectPayment.isPending}
            loadingLabel="Rejecting…"
            className="w-full"
          >
            Reject Payment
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
