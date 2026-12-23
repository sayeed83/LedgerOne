"use client";

import { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  AccountStatus,
  DebitNoteStatus,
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
import { useApplyDebitNote, useDebitNote, usePostDebitNote } from "../hooks/use-debit-notes";
import { getPurchaseErrorMessage } from "../utils/purchase-error-messages";

export function DebitNoteDetailScreen() {
  const router = useRouter();
  const params = useParams<{ debitNoteUuid: string }>();
  const debitNoteUuid = params.debitNoteUuid;

  const debitNoteQuery = useDebitNote(debitNoteUuid);
  const companyUuid = debitNoteQuery.data?.companyUuid ?? "";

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

  const postDebitNote = usePostDebitNote(companyUuid, debitNoteUuid);
  const applyDebitNote = useApplyDebitNote(companyUuid, debitNoteUuid);

  const [isPostOpen, setIsPostOpen] = useState(false);
  const [payableAccountUuid, setPayableAccountUuid] = useState("");
  const [inventoryOrExpenseAccountUuid, setInventoryOrExpenseAccountUuid] = useState("");
  const [taxInputAccountUuid, setTaxInputAccountUuid] = useState("");

  const currencyLabel = useMemo(() => {
    const uuid = debitNoteQuery.data?.currencyUuid;
    if (!uuid) return "—";
    const match = (currenciesQuery.data ?? []).find((c) => c.uuid === uuid);
    return match ? `${match.isoCode} — ${match.name}` : uuid;
  }, [currenciesQuery.data, debitNoteQuery.data?.currencyUuid]);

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

  const debitNote = debitNoteQuery.data;
  const hasTax = debitNote ? Number(debitNote.taxAmount) > 0 : false;

  return (
    <div>
      <PageHeader
        title="Debit Note"
        description="Debit Note details, reversing AP Journal Entry posting, and Purchase Invoice application (Ch.59)."
        actions={
          <LoadingButton variant="ghost" size="sm" isLoading={false} onClick={() => router.push("/debit-notes")}>
            Back to Debit Notes
          </LoadingButton>
        }
      />

      {debitNoteQuery.isLoading && (
        <Card>
          <CardContent className="pt-6">
            <Skeleton variant="text" className="w-1/3" />
          </CardContent>
        </Card>
      )}

      {debitNoteQuery.isError && (
        <Alert
          variant="error"
          message={getPurchaseErrorMessage(debitNoteQuery.error) ?? "Failed to load Debit Note."}
        />
      )}

      {debitNote && (
        <div className="flex flex-col gap-6">
          <ErrorAlert message={getPurchaseErrorMessage(applyDebitNote.error)} />

          <Card>
            <CardHeader className="flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-500/15 text-primary-400">
                  <ArrowsRightLeftIcon className="h-5 w-5" />
                </span>
                <CardTitle>{debitNote.debitNoteNumber}</CardTitle>
                <StatusBadge status={debitNote.status} />
              </div>
              <div className="flex items-center gap-2">
                {debitNote.status === DebitNoteStatus.Draft && (
                  <LoadingButton size="sm" isLoading={false} onClick={() => setIsPostOpen(true)}>
                    Post Debit Note
                  </LoadingButton>
                )}
                {debitNote.status === DebitNoteStatus.Posted && (
                  <LoadingButton
                    size="sm"
                    isLoading={applyDebitNote.isPending}
                    loadingLabel="Applying…"
                    onClick={() => applyDebitNote.mutate()}
                  >
                    Apply to Purchase Invoice
                  </LoadingButton>
                )}
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 pt-4">
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                <Field label="Reason" value={debitNote.reason.replace(/_/g, " ")} />
                <Field label="Currency" value={currencyLabel} />
                <Field label="Posting Date" value={debitNote.postingDate} />
                <Field label="Journal Entry" value={debitNote.journalEntryUuid ?? "Not posted yet"} />
                <Field label="Subtotal" value={debitNote.subtotalAmount} />
                <Field label="Tax" value={debitNote.taxAmount} />
                <Field label="Total" value={debitNote.totalAmount} />
                <Field
                  label="Applied At"
                  value={debitNote.appliedAt ? debitNote.appliedAt.slice(0, 10) : "Not applied yet"}
                />
              </dl>
              {debitNote.notes && <Field label="Notes" value={debitNote.notes} />}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Debit Note Lines</CardTitle>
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
                    {debitNote.lines.map((line) => {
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
        title="Post Debit Note"
        description="Generates a reversing Journal Entry: Debit Accounts Payable, Credit Inventory/Expense, Credit Tax Input Credit (DBN-002). Posted Debit Notes are immutable."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            postDebitNote.mutate(
              {
                payableAccountUuid,
                inventoryOrExpenseAccountUuid,
                taxInputAccountUuid: hasTax ? taxInputAccountUuid : null,
              },
              { onSuccess: () => setIsPostOpen(false) },
            );
          }}
        >
          <ErrorAlert message={getPurchaseErrorMessage(postDebitNote.error)} />
          <Select
            label="Accounts Payable Account (Debit)"
            placeholder="Select AP account"
            options={accountOptions}
            value={payableAccountUuid}
            onChange={setPayableAccountUuid}
          />
          <Select
            label="Inventory / Expense Account (Credit)"
            placeholder="Select Inventory or Expense account"
            options={accountOptions}
            value={inventoryOrExpenseAccountUuid}
            onChange={setInventoryOrExpenseAccountUuid}
          />
          {hasTax && (
            <Select
              label="Tax Input Credit Account (Credit)"
              placeholder="Select Tax Input Credit account"
              options={accountOptions}
              value={taxInputAccountUuid}
              onChange={setTaxInputAccountUuid}
            />
          )}
          <LoadingButton
            type="submit"
            isLoading={postDebitNote.isPending}
            disabled={!payableAccountUuid || !inventoryOrExpenseAccountUuid || (hasTax && !taxInputAccountUuid)}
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
