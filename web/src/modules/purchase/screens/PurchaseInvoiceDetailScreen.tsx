"use client";

import { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  AccountStatus,
  DebitNoteReason,
  PurchaseInvoiceStatus,
  type AccountResponseDto,
  type CurrencyResponseDto,
  type ProductResponseDto,
} from "@ledgerone/shared-types";
import {
  Alert,
  BookOpenIcon,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Drawer,
  ErrorAlert,
  LoadingButton,
  Select,
  Skeleton,
  TextInput,
} from "@ledgerone/ui";
import * as accountingService from "@/services/accounting.service";
import * as inventoryService from "@/services/inventory.service";
import type { ApiError } from "@/services/api-client";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { useCreateDebitNote, useDebitNotesByCompany } from "../hooks/use-debit-notes";
import {
  useMatchPurchaseInvoice,
  usePostPurchaseInvoice,
  usePurchaseInvoice,
} from "../hooks/use-purchase-invoices";
import { getPurchaseErrorMessage } from "../utils/purchase-error-messages";

const REASON_OPTIONS = [
  { value: DebitNoteReason.ShortageClaim, label: "Shortage Claim" },
  { value: DebitNoteReason.PriceCorrection, label: "Price Correction" },
  { value: DebitNoteReason.PurchaseReturn, label: "Purchase Return" },
];

export function PurchaseInvoiceDetailScreen() {
  const router = useRouter();
  const params = useParams<{ purchaseInvoiceUuid: string }>();
  const purchaseInvoiceUuid = params.purchaseInvoiceUuid;

  const invoiceQuery = usePurchaseInvoice(purchaseInvoiceUuid);
  const companyUuid = invoiceQuery.data?.companyUuid ?? "";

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

  const matchInvoice = useMatchPurchaseInvoice(purchaseInvoiceUuid);
  const postInvoice = usePostPurchaseInvoice(companyUuid, purchaseInvoiceUuid);
  const debitNotesQuery = useDebitNotesByCompany(companyUuid || null, purchaseInvoiceUuid);
  const createDebitNote = useCreateDebitNote(companyUuid, purchaseInvoiceUuid);

  const [isPostOpen, setIsPostOpen] = useState(false);
  const [inventoryOrExpenseAccountUuid, setInventoryOrExpenseAccountUuid] = useState("");
  const [payableAccountUuid, setPayableAccountUuid] = useState("");
  const [taxInputAccountUuid, setTaxInputAccountUuid] = useState("");
  const [taxPayableAccountUuid, setTaxPayableAccountUuid] = useState("");

  const [isDebitOpen, setIsDebitOpen] = useState(false);
  const [debitNoteNumber, setDebitNoteNumber] = useState("");
  const [debitPostingDate, setDebitPostingDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [debitReason, setDebitReason] = useState<string>(DebitNoteReason.ShortageClaim);
  const [selectedLineUuid, setSelectedLineUuid] = useState("");
  const [debitQuantity, setDebitQuantity] = useState("");
  const [debitUnitPrice, setDebitUnitPrice] = useState("");
  const [debitNotes, setDebitNotes] = useState("");

  const currencyLabel = useMemo(() => {
    const uuid = invoiceQuery.data?.currencyUuid;
    if (!uuid) return "—";
    const match = (currenciesQuery.data ?? []).find((c) => c.uuid === uuid);
    return match ? `${match.isoCode} — ${match.name}` : uuid;
  }, [currenciesQuery.data, invoiceQuery.data?.currencyUuid]);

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

  const inv = invoiceQuery.data;
  const hasTax = inv ? Number(inv.taxAmount) > 0 : false;
  const hasCreditableTax = inv ? Number(inv.creditableTaxAmount) > 0 : false;
  const ineligibleTaxAmount = inv
    ? Math.max(0, Number(inv.taxAmount) - Number(inv.creditableTaxAmount)).toFixed(4)
    : "0.0000";
  const outstandingNum = inv
    ? Number(inv.totalAmount) - Number(inv.paidAmount) - Number(inv.debitedAmount)
    : 0;
  const outstandingBalance = outstandingNum.toFixed(4);
  const canCreateDebitNote =
    Boolean(inv) &&
    (inv!.status === PurchaseInvoiceStatus.Posted || inv!.status === PurchaseInvoiceStatus.PartiallyPaid) &&
    outstandingNum > 0;
  const invoiceLineOptions = useMemo(
    () =>
      (inv?.lines ?? []).map((line) => {
        const product = productByUuid.get(line.productUuid);
        const label = product ? `${product.productCode} — ${product.name}` : line.productUuid;
        return { value: line.uuid, label: `${label} (qty ${line.quantity} @ ${line.unitPrice})` };
      }),
    [inv?.lines, productByUuid],
  );

  return (
    <div>
      <PageHeader
        title="Purchase Invoice"
        description="Three-way match verification (PO-004, PIV-001) and Accounts Payable Journal Entry posting (Ch.58)."
        actions={
          <div className="flex items-center gap-2">
            {inv && (
              <LoadingButton
                variant="secondary"
                size="sm"
                isLoading={false}
                onClick={() => router.push(`/purchase-invoices/${inv.uuid}/print`)}
              >
                Print / Download PDF
              </LoadingButton>
            )}
            <LoadingButton variant="ghost" size="sm" isLoading={false} onClick={() => router.push("/purchase-invoices")}>
              Back to Purchase Invoices
            </LoadingButton>
          </div>
        }
      />

      {invoiceQuery.isLoading && (
        <Card>
          <CardContent className="pt-6">
            <Skeleton variant="text" className="w-1/3" />
          </CardContent>
        </Card>
      )}

      {invoiceQuery.isError && (
        <Alert
          variant="error"
          message={getPurchaseErrorMessage(invoiceQuery.error) ?? "Failed to load Purchase Invoice."}
        />
      )}

      {inv && (
        <div className="flex flex-col gap-6">
          <ErrorAlert message={getPurchaseErrorMessage(matchInvoice.error)} />
          {inv.discrepancyNotes && <Alert variant="error" message={`Three-Way Match Discrepancy: ${inv.discrepancyNotes}`} />}

          <Card>
            <CardHeader className="flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-500/15 text-primary-400">
                  <BookOpenIcon className="h-5 w-5" />
                </span>
                <CardTitle>{inv.invoiceNumber}</CardTitle>
                <StatusBadge status={inv.status} />
              </div>
              <div className="flex items-center gap-2">
                {(inv.status === PurchaseInvoiceStatus.Draft ||
                  inv.status === PurchaseInvoiceStatus.Discrepancy) && (
                  <LoadingButton
                    size="sm"
                    isLoading={matchInvoice.isPending}
                    loadingLabel="Matching…"
                    onClick={() => matchInvoice.mutate()}
                  >
                    Run Three-Way Match
                  </LoadingButton>
                )}
                {inv.status === PurchaseInvoiceStatus.Matched && (
                  <LoadingButton size="sm" isLoading={false} onClick={() => setIsPostOpen(true)}>
                    Post Bill
                  </LoadingButton>
                )}
                {canCreateDebitNote && (
                  <LoadingButton
                    size="sm"
                    variant="secondary"
                    isLoading={false}
                    onClick={() => {
                      const firstLine = inv.lines[0];
                      if (firstLine && !selectedLineUuid) {
                        setSelectedLineUuid(firstLine.uuid);
                        setDebitQuantity(firstLine.quantity);
                        setDebitUnitPrice(firstLine.unitPrice);
                      }
                      setIsDebitOpen(true);
                    }}
                  >
                    Create Debit Note
                  </LoadingButton>
                )}
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 pt-4">
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                <Field label="Currency" value={currencyLabel} />
                <Field label="Posting Date" value={inv.postingDate} />
                <Field label="Due Date" value={inv.dueDate} />
                <Field label="Journal Entry" value={inv.journalEntryUuid ?? "Not posted yet"} />
                <Field label="Subtotal" value={inv.subtotalAmount} />
                <Field label="Tax (Input Credit)" value={inv.taxAmount} />
                <Field label="Total" value={inv.totalAmount} />
                <Field label="Outstanding" value={outstandingBalance} />
                <Field label="Paid" value={inv.paidAmount} />
                <Field label="Debited" value={inv.debitedAmount} />
                <Field label="Reverse Charge" value={inv.isReverseCharge ? "Yes (RVC-001)" : "No"} />
                <Field
                  label="ITC Eligibility"
                  value={`${inv.itcEligibility} (${Number(inv.itcEligiblePercent).toFixed(2)}%)`}
                />
                <Field label="Creditable Tax (ITC)" value={inv.creditableTaxAmount} />
                <Field label="Non-Creditable Tax (Cost)" value={ineligibleTaxAmount} />
                <Field
                  label="Tax Doc Compliant (ITC-002)"
                  value={inv.isTaxDocumentCompliant ? (inv.taxInvoiceDocumentRef ? `Yes — ${inv.taxInvoiceDocumentRef}` : "Yes") : "No"}
                />
              </dl>
              {inv.notes && <Field label="Notes" value={inv.notes} />}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Invoice Lines</CardTitle>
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
                    {inv.lines.map((line) => {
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

          {(debitNotesQuery.data ?? []).length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Debit Notes</CardTitle>
              </CardHeader>
              <CardContent className="pt-4">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-surface-border light:border-light-surface-border text-xs uppercase tracking-wide text-ink-muted light:text-light-ink-muted">
                        <th className="py-2 pr-4">Debit Note #</th>
                        <th className="py-2 pr-4">Reason</th>
                        <th className="py-2 pr-4">Status</th>
                        <th className="py-2 pr-4">Posting Date</th>
                        <th className="py-2">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(debitNotesQuery.data ?? []).map((dn) => (
                        <tr
                          key={dn.uuid}
                          onClick={() => router.push(`/debit-notes/${dn.uuid}`)}
                          className="cursor-pointer border-b border-surface-border/60 light:border-light-surface-border/60 last:border-b-0 hover:bg-surface-hover/50"
                        >
                          <td className="py-3 pr-4 font-medium">{dn.debitNoteNumber}</td>
                          <td className="py-3 pr-4">{dn.reason.replace(/_/g, " ")}</td>
                          <td className="py-3 pr-4">
                            <StatusBadge status={dn.status} />
                          </td>
                          <td className="py-3 pr-4">{dn.postingDate}</td>
                          <td className="py-3">{dn.totalAmount}</td>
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
        isOpen={isPostOpen}
        onClose={() => setIsPostOpen(false)}
        title="Post Purchase Invoice"
        description={
          inv?.isReverseCharge
            ? "Reverse Charge (RVC-001, RVC-002) & ITC (ITC-004): posts Debit Expense/Inventory (+ ineligible tax), Credit AP (subtotal), Debit Tax Input Credit (creditable portion), and Credit Tax Payable (full tax)."
            : "Generates Debit Inventory/Expense (+ non-creditable tax per ITC-004), Debit Tax Input Credit (creditable portion), Credit Accounts Payable (PIV-002). Posted bills are immutable (PIV-004)."
        }
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            postInvoice.mutate(
              {
                inventoryOrExpenseAccountUuid,
                payableAccountUuid,
                taxInputAccountUuid: hasCreditableTax ? taxInputAccountUuid : null,
                taxPayableAccountUuid: inv?.isReverseCharge && hasTax ? taxPayableAccountUuid : null,
              },
              { onSuccess: () => setIsPostOpen(false) },
            );
          }}
        >
          <ErrorAlert message={getPurchaseErrorMessage(postInvoice.error)} />
          {hasCreditableTax && inv && !inv.isTaxDocumentCompliant && (
            <Alert
              variant="error"
              message="ITC-002: A compliant tax invoice document is required before claiming Input Tax Credit."
            />
          )}
          <Select
            label="Inventory / Expense Account (Debit)"
            placeholder="Select Inventory or Expense account"
            options={accountOptions}
            value={inventoryOrExpenseAccountUuid}
            onChange={setInventoryOrExpenseAccountUuid}
          />
          {hasCreditableTax && (
            <Select
              label="Tax Input Credit Account (Debit)"
              placeholder="Select Tax Input Credit account"
              options={accountOptions}
              value={taxInputAccountUuid}
              onChange={setTaxInputAccountUuid}
            />
          )}
          {inv?.isReverseCharge && hasTax && (
            <Select
              label="Tax Payable Account (Self-Assessed Credit)"
              placeholder="Select Tax Payable account"
              options={accountOptions}
              value={taxPayableAccountUuid}
              onChange={setTaxPayableAccountUuid}
            />
          )}
          <Select
            label="Accounts Payable Account (Credit)"
            placeholder="Select AP account"
            options={accountOptions}
            value={payableAccountUuid}
            onChange={setPayableAccountUuid}
          />
          <LoadingButton
            type="submit"
            isLoading={postInvoice.isPending}
            disabled={
              !inventoryOrExpenseAccountUuid ||
              !payableAccountUuid ||
              (hasCreditableTax && !taxInputAccountUuid) ||
              (hasCreditableTax && Boolean(inv && !inv.isTaxDocumentCompliant)) ||
              (Boolean(inv?.isReverseCharge) && hasTax && !taxPayableAccountUuid)
            }
            loadingLabel="Posting…"
            className="w-full"
          >
            Post &amp; Create Journal Entry
          </LoadingButton>
        </form>
      </Drawer>

      <Drawer
        isOpen={isDebitOpen}
        onClose={() => setIsDebitOpen(false)}
        title="Create Debit Note"
        description={`Issue a Debit Note against ${inv?.invoiceNumber ?? "this Purchase Invoice"} (remaining balance: ${outstandingBalance}).`}
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            createDebitNote.mutate(
              {
                purchaseInvoiceUuid,
                debitNoteNumber,
                postingDate: debitPostingDate,
                reason: debitReason as DebitNoteReason,
                notes: debitNotes.trim() || null,
                lines: [
                  {
                    purchaseInvoiceLineUuid: selectedLineUuid,
                    quantity: debitQuantity,
                    unitPrice: debitUnitPrice.trim() || undefined,
                  },
                ],
              },
              {
                onSuccess: (created) => {
                  setIsDebitOpen(false);
                  router.push(`/debit-notes/${created.uuid}`);
                },
              },
            );
          }}
        >
          <ErrorAlert message={getPurchaseErrorMessage(createDebitNote.error)} />
          <TextInput
            label="Debit Note Number"
            placeholder="DBN-2027-001"
            value={debitNoteNumber}
            onChange={(e) => setDebitNoteNumber(e.target.value)}
            required
          />
          <TextInput
            label="Posting Date"
            type="date"
            value={debitPostingDate}
            onChange={(e) => setDebitPostingDate(e.target.value)}
            required
          />
          <Select
            label="Reason"
            placeholder="Select reason"
            options={REASON_OPTIONS}
            value={debitReason}
            onChange={setDebitReason}
          />
          <Select
            label="Purchase Invoice Line"
            placeholder="Select Invoice line"
            options={invoiceLineOptions}
            value={selectedLineUuid}
            onChange={(value) => {
              setSelectedLineUuid(value);
              const matched = inv?.lines.find((l) => l.uuid === value);
              if (matched) {
                setDebitQuantity(matched.quantity);
                setDebitUnitPrice(matched.unitPrice);
              }
            }}
          />
          <TextInput
            label="Quantity to Debit"
            value={debitQuantity}
            onChange={(e) => setDebitQuantity(e.target.value)}
            required
          />
          <TextInput
            label="Unit Price (defaults to billed price)"
            value={debitUnitPrice}
            onChange={(e) => setDebitUnitPrice(e.target.value)}
          />
          <TextInput
            label="Notes"
            placeholder="Optional explanation"
            value={debitNotes}
            onChange={(e) => setDebitNotes(e.target.value)}
          />
          <LoadingButton
            type="submit"
            isLoading={createDebitNote.isPending}
            disabled={!debitNoteNumber || !selectedLineUuid || !debitQuantity}
            loadingLabel="Creating…"
            className="w-full"
          >
            Create Draft Debit Note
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
