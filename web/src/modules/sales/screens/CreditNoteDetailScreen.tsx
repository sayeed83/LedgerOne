"use client";

import { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  AccountStatus,
  CreditNoteStatus,
  type AccountResponseDto,
  type CurrencyResponseDto,
  type ProductResponseDto,
} from "@ledgerone/shared-types";
import {
  Alert,
  ArrowsRightLeftIcon,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Drawer,
  ErrorAlert,
  LoadingButton,
  Select,
  Skeleton,
} from "@ledgerone/ui";
import * as accountingService from "@/services/accounting.service";
import * as inventoryService from "@/services/inventory.service";
import type { ApiError } from "@/services/api-client";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useApplyCreditNote, useCreditNote, usePostCreditNote } from "../hooks/use-credit-notes";
import { getSalesErrorMessage } from "../utils/sales-error-messages";

export function CreditNoteDetailScreen() {
  const router = useRouter();
  const params = useParams<{ creditNoteUuid: string }>();
  const creditNoteUuid = params.creditNoteUuid;

  const creditNoteQuery = useCreditNote(creditNoteUuid);
  const companyUuid = creditNoteQuery.data?.companyUuid ?? "";

  const currenciesQuery = useQuery<CurrencyResponseDto[], ApiError>({
    queryKey: ["accounting", "currencies", "for-select"],
    queryFn: () => accountingService.listCurrencies(),
  });
  const productsQuery = useQuery<ProductResponseDto[], ApiError>({
    queryKey: ["inventory", "products", "for-select", companyUuid],
    queryFn: () => inventoryService.listProductsByCompany(companyUuid),
    enabled: Boolean(companyUuid),
  });
  const accountsQuery = useQuery<AccountResponseDto[], ApiError>({
    queryKey: ["accounting", "accounts", "for-select", companyUuid],
    queryFn: () => accountingService.listAccounts({ companyUuid, status: AccountStatus.Active }),
    enabled: Boolean(companyUuid),
  });

  const postCreditNote = usePostCreditNote(companyUuid, creditNoteUuid);
  const applyCreditNote = useApplyCreditNote(companyUuid, creditNoteUuid);

  const [isPostOpen, setIsPostOpen] = useState(false);
  const [receivableAccountUuid, setReceivableAccountUuid] = useState("");
  const [revenueAccountUuid, setRevenueAccountUuid] = useState("");
  const [taxPayableAccountUuid, setTaxPayableAccountUuid] = useState("");

  const currencyLabel = useMemo(() => {
    const uuid = creditNoteQuery.data?.currencyUuid;
    if (!uuid) return "—";
    const match = (currenciesQuery.data ?? []).find((c) => c.uuid === uuid);
    return match ? `${match.isoCode} — ${match.name}` : uuid;
  }, [currenciesQuery.data, creditNoteQuery.data?.currencyUuid]);

  const productByUuid = useMemo(
    () => new Map((productsQuery.data ?? []).map((p) => [p.uuid, p])),
    [productsQuery.data],
  );
  const accountOptions = useMemo(
    () =>
      (accountsQuery.data ?? [])
        .filter((a) => a.isPostingAccount)
        .map((a) => ({ value: a.uuid, label: `${a.code} — ${a.name}` })),
    [accountsQuery.data],
  );

  const creditNote = creditNoteQuery.data;
  const hasTax = creditNote ? Number(creditNote.taxAmount) > 0 : false;

  return (
    <div>
      <PageHeader
        title="Credit Note"
        description="Credit Note details, reversing Journal Entry posting, and Invoice application (Ch.51)."
        actions={
          <LoadingButton variant="ghost" size="sm" isLoading={false} onClick={() => router.push("/credit-notes")}>
            Back to Credit Notes
          </LoadingButton>
        }
      />

      {creditNoteQuery.isLoading && (
        <Card>
          <CardContent className="pt-6">
            <Skeleton variant="text" className="w-1/3" />
          </CardContent>
        </Card>
      )}

      {creditNoteQuery.isError && (
        <Alert
          variant="error"
          message={getSalesErrorMessage(creditNoteQuery.error) ?? "Failed to load Credit Note."}
        />
      )}

      {creditNote && (
        <div className="flex flex-col gap-6">
          <ErrorAlert message={getSalesErrorMessage(applyCreditNote.error)} />

          <Card>
            <CardHeader className="flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-500/15 text-primary-400">
                  <ArrowsRightLeftIcon className="h-5 w-5" />
                </span>
                <CardTitle>{creditNote.creditNoteNumber}</CardTitle>
                <StatusBadge status={creditNote.status} />
              </div>
              <div className="flex items-center gap-2">
                {creditNote.status === CreditNoteStatus.Draft && (
                  <LoadingButton size="sm" isLoading={false} onClick={() => setIsPostOpen(true)}>
                    Post Credit Note
                  </LoadingButton>
                )}
                {creditNote.status === CreditNoteStatus.Posted && (
                  <LoadingButton
                    size="sm"
                    isLoading={applyCreditNote.isPending}
                    loadingLabel="Applying…"
                    onClick={() => applyCreditNote.mutate()}
                  >
                    Apply to Invoice
                  </LoadingButton>
                )}
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 pt-4">
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                <Field label="Reason" value={creditNote.reason.replace(/_/g, " ")} />
                <Field label="Currency" value={currencyLabel} />
                <Field label="Posting Date" value={creditNote.postingDate} />
                <Field label="Journal Entry" value={creditNote.journalEntryUuid ?? "Not posted yet"} />
                <Field label="Subtotal" value={creditNote.subtotalAmount} />
                <Field label="Tax" value={creditNote.taxAmount} />
                <Field label="Total" value={creditNote.totalAmount} />
                <Field
                  label="Applied At"
                  value={creditNote.appliedAt ? creditNote.appliedAt.slice(0, 10) : "Not applied yet"}
                />
              </dl>
              {creditNote.notes && <Field label="Notes" value={creditNote.notes} />}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Credit Note Lines</CardTitle>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-surface-border light:border-light-surface-border text-xs uppercase tracking-wide text-ink-muted light:text-light-ink-muted">
                      <th className="py-2 pr-4">Product</th>
                      <th className="py-2 pr-4">Qty</th>
                      <th className="py-2 pr-4">Unit Price</th>
                      <th className="py-2 pr-4">Subtotal</th>
                      <th className="py-2 pr-4">Tax %</th>
                      <th className="py-2 pr-4">Tax Amt</th>
                      <th className="py-2">Line Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {creditNote.lines.map((line) => {
                      const product = productByUuid.get(line.productUuid);
                      return (
                        <tr
                          key={line.uuid}
                          className="border-b border-surface-border/60 light:border-light-surface-border/60 last:border-b-0"
                        >
                          <td className="py-3 pr-4">
                            {product ? `${product.productCode} — ${product.name}` : line.productUuid}
                          </td>
                          <td className="py-3 pr-4">{line.quantity}</td>
                          <td className="py-3 pr-4">{line.unitPrice}</td>
                          <td className="py-3 pr-4">{line.lineSubtotal}</td>
                          <td className="py-3 pr-4">{line.taxRate}</td>
                          <td className="py-3 pr-4">{line.taxAmount}</td>
                          <td className="py-3 font-medium">{line.lineTotal}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <Drawer
        isOpen={isPostOpen}
        onClose={() => setIsPostOpen(false)}
        title="Post Credit Note"
        description="Generates a reversing Journal Entry: Debit Revenue/Returns, Debit Tax Payable, Credit AR (CRN-002). Posted Credit Notes are immutable."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            postCreditNote.mutate(
              {
                receivableAccountUuid,
                revenueAccountUuid,
                taxPayableAccountUuid: hasTax ? taxPayableAccountUuid : null,
              },
              { onSuccess: () => setIsPostOpen(false) },
            );
          }}
        >
          <ErrorAlert message={getSalesErrorMessage(postCreditNote.error)} />
          <Select
            label="Sales Revenue / Returns Account (Debit)"
            placeholder="Select Revenue or Returns account"
            options={accountOptions}
            value={revenueAccountUuid}
            onChange={setRevenueAccountUuid}
          />
          {hasTax && (
            <Select
              label="Tax Payable Account (Debit)"
              placeholder="Select Tax Payable account"
              options={accountOptions}
              value={taxPayableAccountUuid}
              onChange={setTaxPayableAccountUuid}
            />
          )}
          <Select
            label="Accounts Receivable Account (Credit)"
            placeholder="Select AR account"
            options={accountOptions}
            value={receivableAccountUuid}
            onChange={setReceivableAccountUuid}
          />
          <LoadingButton
            type="submit"
            isLoading={postCreditNote.isPending}
            disabled={!receivableAccountUuid || !revenueAccountUuid || (hasTax && !taxPayableAccountUuid)}
            loadingLabel="Posting…"
            className="w-full"
          >
            Post &amp; Create Reversing Entry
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
