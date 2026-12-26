"use client";

import { useEffect, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import type {
  CompanyResponseDto,
  CurrencyResponseDto,
  ProductResponseDto,
} from "@ledgerone/shared-types";
import { Alert, LoadingButton, Skeleton } from "@ledgerone/ui";
import * as accountingService from "@/services/accounting.service";
import * as inventoryService from "@/services/inventory.service";
import * as organizationService from "@/services/organization.service";
import type { ApiError } from "@/services/api-client";
import { useCurrentTenant } from "@/hooks/use-current-tenant";
import { downloadDocumentPdf } from "@/utils/invoice-pdf";
import { usePurchaseInvoice } from "../hooks/use-purchase-invoices";
import { getPurchaseErrorMessage } from "../utils/purchase-error-messages";

export function PurchaseInvoicePrintScreen() {
  const router = useRouter();
  const params = useParams<{ purchaseInvoiceUuid: string }>();
  const purchaseInvoiceUuid = params.purchaseInvoiceUuid;
  const { tenantUuid } = useCurrentTenant();

  const invoiceQuery = usePurchaseInvoice(purchaseInvoiceUuid);
  const companyUuid = invoiceQuery.data?.companyUuid ?? "";

  const companyQuery = useQuery<CompanyResponseDto, ApiError>({
    queryKey: ["organization", "company", tenantUuid, companyUuid],
    queryFn: () => organizationService.getCompany(tenantUuid!, companyUuid),
    enabled: Boolean(tenantUuid && companyUuid),
  });
  const currenciesQuery = useQuery<CurrencyResponseDto[], ApiError>({
    queryKey: ["accounting", "currencies", "for-print"],
    queryFn: () => accountingService.listCurrencies(),
  });
  const productsQuery = useQuery<ProductResponseDto[], ApiError>({
    queryKey: ["inventory", "products", "for-print", companyUuid],
    queryFn: () => inventoryService.listProductsByCompany(companyUuid),
    enabled: Boolean(companyUuid),
  });

  const inv = invoiceQuery.data;

  // Sets browser document title so "Save as PDF" defaults to the bill number.
  useEffect(() => {
    if (!inv) return;
    const previous = document.title;
    document.title = inv.invoiceNumber;
    return () => {
      document.title = previous;
    };
  }, [inv]);

  const currency = useMemo(
    () => (currenciesQuery.data ?? []).find((c) => c.uuid === inv?.currencyUuid),
    [currenciesQuery.data, inv?.currencyUuid],
  );
  const productByUuid = useMemo(
    () => new Map((productsQuery.data ?? []).map((p) => [p.uuid, p])),
    [productsQuery.data],
  );

  const money = (value: string) => {
    const formatted = Number(value).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
    return currency ? `${currency.symbol} ${formatted}` : formatted;
  };

  const ineligibleTaxAmount = inv
    ? Math.max(0, Number(inv.taxAmount) - Number(inv.creditableTaxAmount)).toFixed(4)
    : "0.0000";
  const balanceDue = inv
    ? (Number(inv.totalAmount) - Number(inv.paidAmount) - Number(inv.debitedAmount)).toFixed(4)
    : "0.0000";

  if (invoiceQuery.isLoading) {
    return (
      <div className="mx-auto max-w-4xl rounded-xl border border-surface-border bg-surface-card p-8">
        <Skeleton variant="text" className="w-1/3" />
      </div>
    );
  }

  if (invoiceQuery.isError || !inv) {
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <Alert
          variant="error"
          message={
            getPurchaseErrorMessage(invoiceQuery.error) ??
            "Failed to load Purchase Invoice for printing."
          }
        />
        <LoadingButton
          variant="ghost"
          size="sm"
          isLoading={false}
          onClick={() => router.push(`/purchase-invoices/${purchaseInvoiceUuid}`)}
        >
          Back to Purchase Invoice
        </LoadingButton>
      </div>
    );
  }

  const company = companyQuery.data;

  const handleDownloadPdf = () => {
    downloadDocumentPdf({
      documentLabel: "Purchase Invoice (Vendor Bill)",
      documentNumber: inv.invoiceNumber,
      status: inv.status,
      companyName: company?.legalName ?? "LedgerOne",
      companyDetails: company
        ? [
            `Company Code: ${company.companyCode}`,
            `Tax Reg. No: ${company.taxRegistrationNumber}`,
            `Country: ${company.country}`,
          ]
        : [],
      postingDate: inv.postingDate,
      dueDate: inv.dueDate,
      currencyCode: currency?.isoCode ?? "INR",
      extraMeta: [
        { label: "Reverse Charge", value: inv.isReverseCharge ? "Yes" : "No" },
        {
          label: "ITC Eligibility",
          value: `${inv.itcEligibility} (${Number(inv.itcEligiblePercent).toFixed(2)}%)`,
        },
        {
          label: "Creditable ITC",
          value: `${currency?.isoCode ?? "INR"} ${Number(inv.creditableTaxAmount).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`,
        },
        { label: "Tax Doc Compliant", value: inv.isTaxDocumentCompliant ? "Yes" : "No" },
      ],
      lines: inv.lines.map((line, index) => {
        const product = productByUuid.get(line.productUuid);
        return {
          index: index + 1,
          label: product ? `${product.productCode} — ${product.name}` : line.productUuid,
          description: line.description,
          quantity: line.quantity,
          unitPrice: line.unitPrice,
          taxRate: line.taxRate,
          taxAmount: line.taxAmount,
          lineTotal: line.lineTotal,
        };
      }),
      notes: inv.notes,
      footerReferences: [
        ...(inv.taxInvoiceDocumentRef
          ? [{ label: "Vendor Tax Ref", value: inv.taxInvoiceDocumentRef }]
          : []),
        ...(inv.journalEntryUuid
          ? [{ label: "GL Reference", value: inv.journalEntryUuid }]
          : []),
      ],
      summary: [
        { label: "Subtotal", value: inv.subtotalAmount },
        { label: "Tax (Input Credit)", value: inv.taxAmount },
        ...(Number(ineligibleTaxAmount) > 0
          ? [{ label: "Non-Creditable Tax", value: ineligibleTaxAmount }]
          : []),
        { label: "Total", value: inv.totalAmount, emphasis: "total" },
        { label: "Paid", value: inv.paidAmount },
        ...(Number(inv.debitedAmount) > 0
          ? [{ label: "Debited", value: inv.debitedAmount }]
          : []),
        { label: "Balance Due", value: balanceDue, emphasis: "balance" },
      ],
    });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <LoadingButton
          variant="ghost"
          size="sm"
          isLoading={false}
          onClick={() => router.push(`/purchase-invoices/${purchaseInvoiceUuid}`)}
        >
          ← Back to Purchase Invoice
        </LoadingButton>
        <div className="flex items-center gap-2">
          <LoadingButton variant="secondary" size="sm" isLoading={false} onClick={() => window.print()}>
            Print
          </LoadingButton>
          <LoadingButton size="sm" isLoading={false} onClick={handleDownloadPdf}>
            Download PDF
          </LoadingButton>
        </div>
      </div>

      <article className="rounded-xl border border-slate-200 bg-white p-8 text-slate-900 shadow-sm print:rounded-none print:border-0 print:p-0 print:shadow-none sm:p-10">
        <header className="flex flex-wrap items-start justify-between gap-6 border-b border-slate-200 pb-6">
          <div>
            <div className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-700">
              Purchase Invoice (Vendor Bill)
            </div>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">
              {company?.legalName ?? "LedgerOne"}
            </h1>
            {company && (
              <div className="mt-2 space-y-0.5 text-xs text-slate-600">
                <div>Company Code: {company.companyCode}</div>
                <div>Tax Reg. No: {company.taxRegistrationNumber}</div>
                <div>Country: {company.country}</div>
              </div>
            )}
          </div>

          <div className="text-left sm:text-right">
            <div className="text-lg font-bold text-slate-900">{inv.invoiceNumber}</div>
            <div className="mt-1 inline-block rounded-full border border-slate-300 bg-slate-100 px-2.5 py-0.5 text-xs font-semibold uppercase tracking-wide text-slate-700">
              {inv.status.replace(/_/g, " ")}
            </div>
            <dl className="mt-3 space-y-1 text-xs text-slate-600">
              <div>
                <dt className="inline font-medium text-slate-800">Posting Date: </dt>
                <dd className="inline">{inv.postingDate.slice(0, 10)}</dd>
              </div>
              <div>
                <dt className="inline font-medium text-slate-800">Due Date: </dt>
                <dd className="inline">{inv.dueDate.slice(0, 10)}</dd>
              </div>
              <div>
                <dt className="inline font-medium text-slate-800">Currency: </dt>
                <dd className="inline">
                  {currency ? `${currency.isoCode} (${currency.symbol})` : inv.currencyUuid}
                </dd>
              </div>
            </dl>
          </div>
        </header>

        <section className="mt-5 grid grid-cols-2 gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs sm:grid-cols-4">
          <div>
            <div className="font-semibold uppercase tracking-wide text-slate-500">Reverse Charge</div>
            <div className="mt-0.5 font-medium text-slate-900">{inv.isReverseCharge ? "Yes" : "No"}</div>
          </div>
          <div>
            <div className="font-semibold uppercase tracking-wide text-slate-500">ITC Eligibility</div>
            <div className="mt-0.5 font-medium text-slate-900">
              {inv.itcEligibility} ({Number(inv.itcEligiblePercent).toFixed(2)}%)
            </div>
          </div>
          <div>
            <div className="font-semibold uppercase tracking-wide text-slate-500">Creditable ITC</div>
            <div className="mt-0.5 font-medium text-slate-900">{money(inv.creditableTaxAmount)}</div>
          </div>
          <div>
            <div className="font-semibold uppercase tracking-wide text-slate-500">Tax Doc Compliant</div>
            <div className="mt-0.5 font-medium text-slate-900">
              {inv.isTaxDocumentCompliant ? "Yes" : "No"}
            </div>
          </div>
        </section>

        <section className="mt-6">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b-2 border-slate-900 bg-slate-50 text-xs uppercase tracking-wide text-slate-700">
                <th className="px-3 py-2.5">#</th>
                <th className="px-3 py-2.5">Item / Description</th>
                <th className="px-3 py-2.5 text-right">Qty</th>
                <th className="px-3 py-2.5 text-right">Unit Price</th>
                <th className="px-3 py-2.5 text-right">Tax %</th>
                <th className="px-3 py-2.5 text-right">Tax</th>
                <th className="px-3 py-2.5 text-right">Line Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {inv.lines.map((line, index) => {
                const product = productByUuid.get(line.productUuid);
                return (
                  <tr key={line.uuid}>
                    <td className="px-3 py-3 text-slate-500">{index + 1}</td>
                    <td className="px-3 py-3">
                      <div className="font-medium text-slate-900">
                        {product ? `${product.productCode} — ${product.name}` : line.productUuid}
                      </div>
                      {line.description && (
                        <div className="text-xs text-slate-500">{line.description}</div>
                      )}
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums">
                      {Number(line.quantity).toLocaleString("en-IN", { maximumFractionDigits: 4 })}
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums">{money(line.unitPrice)}</td>
                    <td className="px-3 py-3 text-right tabular-nums">
                      {Number(line.taxRate).toFixed(2)}%
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums">{money(line.taxAmount)}</td>
                    <td className="px-3 py-3 text-right font-medium tabular-nums">
                      {money(line.lineTotal)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>

        <section className="mt-8 flex flex-wrap justify-between gap-6 border-t border-slate-200 pt-6">
          <div className="max-w-sm space-y-2 text-xs text-slate-600">
            {inv.notes && (
              <div>
                <div className="font-semibold uppercase tracking-wide text-slate-800">Notes</div>
                <p className="mt-1 whitespace-pre-wrap">{inv.notes}</p>
              </div>
            )}
            {inv.taxInvoiceDocumentRef && (
              <div>
                <span className="font-medium text-slate-800">Vendor Tax Ref: </span>
                <span>{inv.taxInvoiceDocumentRef}</span>
              </div>
            )}
            {inv.journalEntryUuid && (
              <div>
                <span className="font-medium text-slate-800">GL Reference: </span>
                <span className="font-mono">{inv.journalEntryUuid}</span>
              </div>
            )}
          </div>

          <dl className="w-full max-w-xs space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-slate-600">Subtotal</dt>
              <dd className="tabular-nums font-medium">{money(inv.subtotalAmount)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-600">Tax (Input Credit)</dt>
              <dd className="tabular-nums font-medium">{money(inv.taxAmount)}</dd>
            </div>
            {Number(ineligibleTaxAmount) > 0 && (
              <div className="flex justify-between text-xs text-slate-600">
                <dt>Non-Creditable Tax (Cost)</dt>
                <dd className="tabular-nums">{money(ineligibleTaxAmount)}</dd>
              </div>
            )}
            <div className="flex justify-between border-t border-slate-300 pt-2 text-base font-bold text-slate-900">
              <dt>Total</dt>
              <dd className="tabular-nums">{money(inv.totalAmount)}</dd>
            </div>
            <div className="flex justify-between text-xs text-slate-600">
              <dt>Paid</dt>
              <dd className="tabular-nums">- {money(inv.paidAmount)}</dd>
            </div>
            {Number(inv.debitedAmount) > 0 && (
              <div className="flex justify-between text-xs text-slate-600">
                <dt>Debited</dt>
                <dd className="tabular-nums">- {money(inv.debitedAmount)}</dd>
              </div>
            )}
            <div className="flex justify-between border-t border-slate-900 bg-slate-50 px-2 py-2 font-bold text-slate-900">
              <dt>Balance Due</dt>
              <dd className="tabular-nums">{money(balanceDue)}</dd>
            </div>
          </dl>
        </section>

        <footer className="mt-12 flex items-end justify-between border-t border-slate-200 pt-6 text-xs text-slate-500">
          <div>Generated by LedgerOne ERP</div>
          <div className="text-right">
            <div className="h-10 w-44 border-b border-slate-400" />
            <div className="mt-1 font-medium text-slate-700">Authorized Signatory</div>
          </div>
        </footer>
      </article>
    </div>
  );
}
