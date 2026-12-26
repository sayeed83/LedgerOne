"use client";

import { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  AccountStatus,
  CreditNoteReason,
  InvoiceStatus,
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
import { useCreateCreditNote, useCreditNotesByCompany } from "../hooks/use-credit-notes";
import { useCreateSalesReturn, useSalesReturnsByCompany } from "../hooks/use-sales-returns";
import { useCompanyWarehouses } from "../hooks/use-sales-orders";
import { useInvoice, usePostInvoice } from "../hooks/use-invoices";
import { getSalesErrorMessage } from "../utils/sales-error-messages";

const REASON_OPTIONS = [
  { value: CreditNoteReason.SalesReturn, label: "Sales Return" },
  { value: CreditNoteReason.PriceCorrection, label: "Price Correction" },
  { value: CreditNoteReason.Goodwill, label: "Goodwill Adjustment" },
];

export function InvoiceDetailScreen() {
  const router = useRouter();
  const params = useParams<{ invoiceUuid: string }>();
  const invoiceUuid = params.invoiceUuid;

  const invoiceQuery = useInvoice(invoiceUuid);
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

  const postInvoice = usePostInvoice(companyUuid, invoiceUuid);
  const createCreditNote = useCreateCreditNote(companyUuid, invoiceUuid);
  const creditNotesQuery = useCreditNotesByCompany(companyUuid || null, invoiceUuid);
  const createSalesReturn = useCreateSalesReturn(companyUuid, invoiceUuid);
  const salesReturnsQuery = useSalesReturnsByCompany(companyUuid || null, invoiceUuid);
  const warehousesQuery = useCompanyWarehouses(companyUuid || null);

  const [isPostOpen, setIsPostOpen] = useState(false);
  const [receivableAccountUuid, setReceivableAccountUuid] = useState("");
  const [revenueAccountUuid, setRevenueAccountUuid] = useState("");
  const [taxPayableAccountUuid, setTaxPayableAccountUuid] = useState("");
  const [allowCreditOverride, setAllowCreditOverride] = useState(false);

  const [isCreditOpen, setIsCreditOpen] = useState(false);
  const [creditNoteNumber, setCreditNoteNumber] = useState("");
  const [creditPostingDate, setCreditPostingDate] = useState(new Date().toISOString().slice(0, 10));
  const [creditReason, setCreditReason] = useState<string>(CreditNoteReason.SalesReturn);
  const [creditNotes, setCreditNotes] = useState("");
  const [selectedLineUuid, setSelectedLineUuid] = useState("");
  const [creditQuantity, setCreditQuantity] = useState("");
  const [creditUnitPrice, setCreditUnitPrice] = useState("");

  const [isReturnOpen, setIsReturnOpen] = useState(false);
  const [returnNumber, setReturnNumber] = useState("");
  const [returnDate, setReturnDate] = useState(new Date().toISOString().slice(0, 10));
  const [returnWarehouseUuid, setReturnWarehouseUuid] = useState("");
  const [returnReason, setReturnReason] = useState("");
  const [returnLineUuid, setReturnLineUuid] = useState("");
  const [returnQuantity, setReturnQuantity] = useState("");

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

  const invoice = invoiceQuery.data;
  const hasTax = invoice ? Number(invoice.taxAmount) > 0 : false;
  const outstandingBalance = invoice
    ? (Number(invoice.totalAmount) - Number(invoice.paidAmount) - Number(invoice.creditedAmount)).toFixed(4)
    : "0.0000";
  const canIssueCreditNote = Boolean(
    invoice &&
      (invoice.status === InvoiceStatus.Posted || invoice.status === InvoiceStatus.PartiallyPaid) &&
      Number(outstandingBalance) > 0,
  );
  const warehouseOptions = useMemo(
    () => (warehousesQuery.data ?? []).map((w) => ({ value: w.uuid, label: `${w.warehouseCode} — ${w.name}` })),
    [warehousesQuery.data],
  );
  const invoiceLineOptions = useMemo(
    () =>
      (invoice?.lines ?? []).map((line) => {
        const product = productByUuid.get(line.productUuid);
        const label = product ? `${product.productCode} — ${product.name}` : line.productUuid;
        return { value: line.uuid, label: `${label} (qty ${line.quantity} @ ${line.unitPrice})` };
      }),
    [invoice?.lines, productByUuid],
  );

  return (
    <div>
      <PageHeader
        title="Invoice"
        description="Sales Invoice details, tax totals, and Journal Entry posting (Ch.50)."
        actions={
          <div className="flex items-center gap-2">
            {invoice && (
              <LoadingButton
                variant="secondary"
                size="sm"
                isLoading={false}
                onClick={() => router.push(`/invoices/${invoice.uuid}/print`)}
              >
                Print / Download PDF
              </LoadingButton>
            )}
            <LoadingButton variant="ghost" size="sm" isLoading={false} onClick={() => router.push("/invoices")}>
              Back to Invoices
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
        <Alert variant="error" message={getSalesErrorMessage(invoiceQuery.error) ?? "Failed to load Invoice."} />
      )}

      {invoice && (
        <div className="flex flex-col gap-6">
          <Card>
            <CardHeader className="flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-500/15 text-primary-400">
                  <BookOpenIcon className="h-5 w-5" />
                </span>
                <CardTitle>{invoice.invoiceNumber}</CardTitle>
                <StatusBadge status={invoice.status} />
              </div>
              {invoice.status === InvoiceStatus.Draft && (
                <LoadingButton size="sm" isLoading={false} onClick={() => setIsPostOpen(true)}>
                  Post Invoice
                </LoadingButton>
              )}
              {canIssueCreditNote && (
                <div className="flex items-center gap-2">
                  <LoadingButton
                    variant="ghost"
                    size="sm"
                    isLoading={false}
                    onClick={() => {
                      const first = invoice.lines[0];
                      setReturnLineUuid(first?.uuid ?? "");
                      setReturnQuantity(first?.quantity ?? "");
                      setIsReturnOpen(true);
                    }}
                  >
                    Request Return
                  </LoadingButton>
                  <LoadingButton
                    size="sm"
                    isLoading={false}
                    onClick={() => {
                      const first = invoice.lines[0];
                      setSelectedLineUuid(first?.uuid ?? "");
                      setCreditQuantity(first?.quantity ?? "");
                      setCreditUnitPrice(first?.unitPrice ?? "");
                      setIsCreditOpen(true);
                    }}
                  >
                    Create Credit Note
                  </LoadingButton>
                </div>
              )}
            </CardHeader>
            <CardContent className="flex flex-col gap-4 pt-4">
              <dl className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                <Field label="Currency" value={currencyLabel} />
                <Field label="Posting Date" value={invoice.postingDate} />
                <Field label="Due Date" value={invoice.dueDate} />
                <Field label="Journal Entry" value={invoice.journalEntryUuid ?? "Not posted yet"} />
                <Field label="Subtotal" value={invoice.subtotalAmount} />
                <Field label="Tax" value={invoice.taxAmount} />
                <Field label="Total" value={invoice.totalAmount} />
                <Field label="Paid Amount" value={invoice.paidAmount} />
                <Field label="Credited Amount" value={invoice.creditedAmount} />
                <Field label="Outstanding Balance" value={outstandingBalance} />
              </dl>
              {invoice.notes && <Field label="Notes" value={invoice.notes} />}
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
                    {invoice.lines.map((line) => {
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

          {(creditNotesQuery.data ?? []).length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Credit Notes</CardTitle>
              </CardHeader>
              <CardContent className="pt-4">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-surface-border light:border-light-surface-border text-xs uppercase tracking-wide text-ink-muted light:text-light-ink-muted">
                        <th className="py-2 pr-4">Credit Note #</th>
                        <th className="py-2 pr-4">Reason</th>
                        <th className="py-2 pr-4">Status</th>
                        <th className="py-2 pr-4">Posting Date</th>
                        <th className="py-2">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(creditNotesQuery.data ?? []).map((cn) => (
                        <tr
                          key={cn.uuid}
                          onClick={() => router.push(`/credit-notes/${cn.uuid}`)}
                          className="cursor-pointer border-b border-surface-border/60 light:border-light-surface-border/60 last:border-b-0 hover:bg-surface-hover/50"
                        >
                          <td className="py-3 pr-4 font-medium">{cn.creditNoteNumber}</td>
                          <td className="py-3 pr-4">{cn.reason.replace(/_/g, " ")}</td>
                          <td className="py-3 pr-4">
                            <StatusBadge status={cn.status} />
                          </td>
                          <td className="py-3 pr-4">{cn.postingDate}</td>
                          <td className="py-3">{cn.totalAmount}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}

          {(salesReturnsQuery.data ?? []).length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Sales Returns</CardTitle>
              </CardHeader>
              <CardContent className="pt-4">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-surface-border light:border-light-surface-border text-xs uppercase tracking-wide text-ink-muted light:text-light-ink-muted">
                        <th className="py-2 pr-4">Return #</th>
                        <th className="py-2 pr-4">Status</th>
                        <th className="py-2 pr-4">Return Date</th>
                        <th className="py-2">Reason</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(salesReturnsQuery.data ?? []).map((ret) => (
                        <tr
                          key={ret.uuid}
                          onClick={() => router.push(`/sales-returns/${ret.uuid}`)}
                          className="cursor-pointer border-b border-surface-border/60 light:border-light-surface-border/60 last:border-b-0 hover:bg-surface-hover/50"
                        >
                          <td className="py-3 pr-4 font-medium">{ret.returnNumber}</td>
                          <td className="py-3 pr-4">
                            <StatusBadge status={ret.status} />
                          </td>
                          <td className="py-3 pr-4">{ret.returnDate}</td>
                          <td className="py-3">{ret.reason ?? "—"}</td>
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
        title="Post Sales Invoice"
        description="Generates a balanced Journal Entry: Debit AR, Credit Revenue, Credit Tax Payable (INV-002). Posted Invoices are immutable (INV-004)."
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            postInvoice.mutate(
              {
                receivableAccountUuid,
                revenueAccountUuid,
                taxPayableAccountUuid: hasTax ? taxPayableAccountUuid : null,
                allowCreditOverride,
              },
              { onSuccess: () => setIsPostOpen(false) },
            );
          }}
        >
          <ErrorAlert message={getSalesErrorMessage(postInvoice.error)} />
          <Select
            label="Accounts Receivable Account (Debit)"
            placeholder="Select AR account"
            options={accountOptions}
            value={receivableAccountUuid}
            onChange={setReceivableAccountUuid}
          />
          <Select
            label="Sales Revenue Account (Credit)"
            placeholder="Select Revenue account"
            options={accountOptions}
            value={revenueAccountUuid}
            onChange={setRevenueAccountUuid}
          />
          {hasTax && (
            <Select
              label="Tax Payable Account (Credit)"
              placeholder="Select Tax Payable account"
              options={accountOptions}
              value={taxPayableAccountUuid}
              onChange={setTaxPayableAccountUuid}
            />
          )}
          <label className="flex items-center gap-2 text-xs text-ink-muted light:text-light-ink-muted">
            <input
              type="checkbox"
              checked={allowCreditOverride}
              onChange={(e) => setAllowCreditOverride(e.target.checked)}
            />
            Allow credit-limit override
          </label>
          <LoadingButton
            type="submit"
            isLoading={postInvoice.isPending}
            disabled={!receivableAccountUuid || !revenueAccountUuid || (hasTax && !taxPayableAccountUuid)}
            loadingLabel="Posting…"
            className="w-full"
          >
            Post &amp; Create Journal Entry
          </LoadingButton>
        </form>
      </Drawer>

      <Drawer
        isOpen={isCreditOpen}
        onClose={() => setIsCreditOpen(false)}
        title="Create Credit Note"
        description={`Issue a Credit Note against ${invoice?.invoiceNumber ?? "this Invoice"} (remaining balance: ${outstandingBalance}).`}
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            createCreditNote.mutate(
              {
                invoiceUuid,
                creditNoteNumber,
                postingDate: creditPostingDate,
                reason: creditReason as CreditNoteReason,
                notes: creditNotes.trim() || null,
                lines: [
                  {
                    invoiceLineUuid: selectedLineUuid,
                    quantity: creditQuantity,
                    unitPrice: creditUnitPrice.trim() || undefined,
                  },
                ],
              },
              {
                onSuccess: (created) => {
                  setIsCreditOpen(false);
                  router.push(`/credit-notes/${created.uuid}`);
                },
              },
            );
          }}
        >
          <ErrorAlert message={getSalesErrorMessage(createCreditNote.error)} />
          <TextInput
            label="Credit Note Number"
            placeholder="CRN-2027-001"
            value={creditNoteNumber}
            onChange={(e) => setCreditNoteNumber(e.target.value)}
            required
          />
          <TextInput
            label="Posting Date"
            type="date"
            value={creditPostingDate}
            onChange={(e) => setCreditPostingDate(e.target.value)}
            required
          />
          <Select
            label="Reason"
            placeholder="Select reason"
            options={REASON_OPTIONS}
            value={creditReason}
            onChange={setCreditReason}
          />
          <Select
            label="Invoice Line"
            placeholder="Select Invoice line"
            options={invoiceLineOptions}
            value={selectedLineUuid}
            onChange={(value) => {
              setSelectedLineUuid(value);
              const matched = invoice?.lines.find((l) => l.uuid === value);
              if (matched) {
                setCreditQuantity(matched.quantity);
                setCreditUnitPrice(matched.unitPrice);
              }
            }}
          />
          <TextInput
            label="Quantity to Credit"
            value={creditQuantity}
            onChange={(e) => setCreditQuantity(e.target.value)}
            required
          />
          <TextInput
            label="Unit Price (defaults to invoiced price)"
            value={creditUnitPrice}
            onChange={(e) => setCreditUnitPrice(e.target.value)}
          />
          <TextInput
            label="Notes"
            placeholder="Optional explanation"
            value={creditNotes}
            onChange={(e) => setCreditNotes(e.target.value)}
          />
          <LoadingButton
            type="submit"
            isLoading={createCreditNote.isPending}
            disabled={!creditNoteNumber || !selectedLineUuid || !creditQuantity}
            loadingLabel="Creating…"
            className="w-full"
          >
            Create Draft Credit Note
          </LoadingButton>
        </form>
      </Drawer>

      <Drawer
        isOpen={isReturnOpen}
        onClose={() => setIsReturnOpen(false)}
        title="Request Sales Return"
        description={`Initiate an RMA return against ${invoice?.invoiceNumber ?? "this Invoice"} (SRT-001).`}
      >
        <form
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            createSalesReturn.mutate(
              {
                invoiceUuid,
                warehouseUuid: returnWarehouseUuid,
                returnNumber: returnNumber.trim(),
                returnDate,
                reason: returnReason.trim() || null,
                lines: [{ invoiceLineUuid: returnLineUuid, quantityReturned: returnQuantity.trim() }],
              },
              {
                onSuccess: (created) => {
                  setIsReturnOpen(false);
                  router.push(`/sales-returns/${created.uuid}`);
                },
              },
            );
          }}
        >
          <ErrorAlert message={getSalesErrorMessage(createSalesReturn.error)} />
          <TextInput
            label="Return Number (RMA)"
            placeholder="RMA-2027-001"
            value={returnNumber}
            onChange={(e) => setReturnNumber(e.target.value)}
            required
          />
          <TextInput
            label="Return Date"
            type="date"
            value={returnDate}
            onChange={(e) => setReturnDate(e.target.value)}
            required
          />
          <Select
            label="Receiving Warehouse"
            placeholder="Select Warehouse"
            options={warehouseOptions}
            value={returnWarehouseUuid}
            onChange={setReturnWarehouseUuid}
          />
          <Select
            label="Invoice Line"
            placeholder="Select Invoice line"
            options={invoiceLineOptions}
            value={returnLineUuid}
            onChange={(value) => {
              setReturnLineUuid(value);
              const matched = invoice?.lines.find((l) => l.uuid === value);
              if (matched) setReturnQuantity(matched.quantity);
            }}
          />
          <TextInput
            label="Quantity Returned"
            value={returnQuantity}
            onChange={(e) => setReturnQuantity(e.target.value)}
            required
          />
          <TextInput
            label="Reason"
            placeholder="Optional return reason"
            value={returnReason}
            onChange={(e) => setReturnReason(e.target.value)}
          />
          <LoadingButton
            type="submit"
            isLoading={createSalesReturn.isPending}
            disabled={!returnNumber.trim() || !returnWarehouseUuid || !returnLineUuid || !returnQuantity.trim()}
            loadingLabel="Submitting…"
            className="w-full"
          >
            Submit Return Request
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
