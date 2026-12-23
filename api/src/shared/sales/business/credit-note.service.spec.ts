import { applyCreditNote, createCreditNote, getCreditNote, listCreditNotesByCompany, postCreditNote } from "./credit-note.service";
import { CreditNoteReason } from "../domain/enums/credit-note-reason.enum";
import { CreditNoteStatus } from "../domain/enums/credit-note-status.enum";
import { InvoiceStatus } from "../domain/enums/invoice-status.enum";
import {
  CreditNoteAlreadyExistsError,
  CreditNoteExceedsInvoiceBalanceError,
  CreditNoteInvoiceNotEligibleError,
  CreditNoteNotFoundError,
  CreditNotePostingFailedError,
  CreditNoteQuantityExceedsInvoiceLineError,
  InvalidCreditNoteStatusTransitionError,
  PermissionDeniedError,
} from "../domain/errors/sales.errors";
import {
  ACTOR_USER_UUID,
  buildCreditNote,
  buildInvoice,
  buildInvoiceLine,
  createFakeAuthorizationPermissionCheckContract,
  createPriceListLineDeps,
} from "./test-support/fixtures";

const TENANT_ID = 1n;
const day = (iso: string) => new Date(`${iso}T00:00:00.000Z`);

const AR_ACCOUNT = "00000000-0000-0000-0000-000000000201";
const REV_ACCOUNT = "00000000-0000-0000-0000-000000000202";
const TAX_ACCOUNT = "00000000-0000-0000-0000-000000000203";

describe("Credit Note service (Ch.51, CRN-001–CRN-003, ADR-014)", () => {
  it("computes exact proportional amount & tax (Example 51.11: 50 * 0.06 = 3.00 + 18% = 0.54 -> 3.54)", async () => {
    const deps = createPriceListLineDeps();
    const invoiceLine = buildInvoiceLine({ quantity: "600.000000", unitPrice: "0.0600", taxRate: "18.0000" });
    const invoice = buildInvoice({
      status: InvoiceStatus.Posted,
      subtotalAmount: "36.0000",
      taxAmount: "6.4800",
      totalAmount: "42.4800",
      paidAmount: "0.0000",
      creditedAmount: "0.0000",
      lines: [invoiceLine],
    });
    deps.repository.findInvoiceByUuid.mockResolvedValue(invoice);
    deps.repository.findCreditNoteByNumber.mockResolvedValue(null);
    deps.repository.createCreditNote.mockImplementation(async (_t, props) => buildCreditNote({ ...props }));

    const result = await createCreditNote(
      {
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        invoiceUuid: invoice.uuid,
        creditNoteNumber: "CRN-2027-001",
        postingDate: day("2027-02-21"),
        reason: CreditNoteReason.SalesReturn,
        lines: [{ invoiceLineUuid: invoiceLine.uuid, quantity: "50" }],
      },
      deps,
    );

    expect(result.subtotalAmount).toBe("3.0000");
    expect(result.taxAmount).toBe("0.5400");
    expect(result.totalAmount).toBe("3.5400");
    expect(deps.repository.createCreditNote).toHaveBeenCalledTimes(1);
  });

  it("rejects creating a Credit Note for a Draft Invoice (CRN-001)", async () => {
    const deps = createPriceListLineDeps();
    const invoice = buildInvoice({ status: InvoiceStatus.Draft });
    deps.repository.findInvoiceByUuid.mockResolvedValue(invoice);

    await expect(
      createCreditNote(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          invoiceUuid: invoice.uuid,
          creditNoteNumber: "CRN-2027-002",
          postingDate: day("2027-02-21"),
          reason: CreditNoteReason.PriceCorrection,
          lines: [{ invoiceLineUuid: invoice.lines[0]!.uuid, quantity: "1" }],
        },
        deps,
      ),
    ).rejects.toThrow(CreditNoteInvoiceNotEligibleError);
  });

  it("rejects duplicate creditNoteNumber in the same Company", async () => {
    const deps = createPriceListLineDeps();
    const invoice = buildInvoice({ status: InvoiceStatus.Posted });
    deps.repository.findInvoiceByUuid.mockResolvedValue(invoice);
    deps.repository.findCreditNoteByNumber.mockResolvedValue(buildCreditNote());

    await expect(
      createCreditNote(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          invoiceUuid: invoice.uuid,
          creditNoteNumber: "CRN-2027-001",
          postingDate: day("2027-02-21"),
          reason: CreditNoteReason.Goodwill,
          lines: [{ invoiceLineUuid: invoice.lines[0]!.uuid, quantity: "1" }],
        },
        deps,
      ),
    ).rejects.toThrow(CreditNoteAlreadyExistsError);
  });

  it("rejects Credit Note quantity exceeding invoiced line quantity (CRN-003)", async () => {
    const deps = createPriceListLineDeps();
    const invoiceLine = buildInvoiceLine({ quantity: "10.000000" });
    const invoice = buildInvoice({ status: InvoiceStatus.Posted, lines: [invoiceLine] });
    deps.repository.findInvoiceByUuid.mockResolvedValue(invoice);
    deps.repository.findCreditNoteByNumber.mockResolvedValue(null);

    await expect(
      createCreditNote(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          invoiceUuid: invoice.uuid,
          creditNoteNumber: "CRN-2027-003",
          postingDate: day("2027-02-21"),
          reason: CreditNoteReason.SalesReturn,
          lines: [{ invoiceLineUuid: invoiceLine.uuid, quantity: "11" }],
        },
        deps,
      ),
    ).rejects.toThrow(CreditNoteQuantityExceedsInvoiceLineError);
  });

  it("rejects Credit Note exceeding Invoice remaining outstanding balance (CRN-001)", async () => {
    const deps = createPriceListLineDeps();
    const invoiceLine = buildInvoiceLine({ quantity: "60.000000", unitPrice: "10.0000", taxRate: "18.0000" });
    const invoice = buildInvoice({
      status: InvoiceStatus.PartiallyPaid,
      totalAmount: "708.0000",
      paidAmount: "600.0000",
      creditedAmount: "0.0000",
      lines: [invoiceLine],
    });
    deps.repository.findInvoiceByUuid.mockResolvedValue(invoice);
    deps.repository.findCreditNoteByNumber.mockResolvedValue(null);

    await expect(
      createCreditNote(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          invoiceUuid: invoice.uuid,
          creditNoteNumber: "CRN-2027-004",
          postingDate: day("2027-02-21"),
          reason: CreditNoteReason.SalesReturn,
          lines: [{ invoiceLineUuid: invoiceLine.uuid, quantity: "10" }],
        },
        deps,
      ),
    ).rejects.toThrow(CreditNoteExceedsInvoiceBalanceError);
  });

  it("posts a Draft Credit Note with reversing Journal Entry lines (CRN-002)", async () => {
    const deps = createPriceListLineDeps();
    const creditNote = buildCreditNote({
      status: CreditNoteStatus.Draft,
      subtotalAmount: "100.0000",
      taxAmount: "18.0000",
      totalAmount: "118.0000",
    });
    const invoice = buildInvoice({ status: InvoiceStatus.Posted, totalAmount: "708.0000", paidAmount: "0.0000", creditedAmount: "0.0000" });
    deps.repository.findCreditNoteByUuid.mockResolvedValue(creditNote);
    deps.repository.findInvoiceById.mockResolvedValue(invoice);
    deps.repository.updateCreditNote.mockImplementation(async (_t, _u, props) =>
      buildCreditNote({ ...creditNote, status: props.status, journalEntryUuid: props.journalEntryUuid }),
    );

    const posted = await postCreditNote(
      {
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        creditNoteUuid: creditNote.uuid,
        receivableAccountUuid: AR_ACCOUNT,
        revenueAccountUuid: REV_ACCOUNT,
        taxPayableAccountUuid: TAX_ACCOUNT,
      },
      deps,
    );

    expect(posted.status).toBe(CreditNoteStatus.Posted);
    expect(posted.journalEntryUuid).toBe("00000000-0000-0000-0000-000000000aaa");
    expect(deps.accountingJournalPosting.createAndPostJournalEntry).toHaveBeenCalledWith(
      expect.objectContaining({
        lines: [
          { accountUuid: REV_ACCOUNT, debitAmount: "100.0000", creditAmount: "0" },
          { accountUuid: AR_ACCOUNT, debitAmount: "0", creditAmount: "118.0000" },
          { accountUuid: TAX_ACCOUNT, debitAmount: "18.0000", creditAmount: "0" },
        ],
      }),
    );
  });

  it("requires taxPayableAccountUuid when taxAmount > 0", async () => {
    const deps = createPriceListLineDeps();
    const creditNote = buildCreditNote({ status: CreditNoteStatus.Draft, taxAmount: "18.0000" });
    deps.repository.findCreditNoteByUuid.mockResolvedValue(creditNote);
    deps.repository.findInvoiceById.mockResolvedValue(buildInvoice({ status: InvoiceStatus.Posted }));

    await expect(
      postCreditNote(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          creditNoteUuid: creditNote.uuid,
          receivableAccountUuid: AR_ACCOUNT,
          revenueAccountUuid: REV_ACCOUNT,
        },
        deps,
      ),
    ).rejects.toThrow(CreditNotePostingFailedError);
  });

  it("propagates Accounting posting failures cleanly", async () => {
    const deps = createPriceListLineDeps();
    const creditNote = buildCreditNote({ status: CreditNoteStatus.Draft, taxAmount: "0.0000", totalAmount: "100.0000" });
    deps.repository.findCreditNoteByUuid.mockResolvedValue(creditNote);
    deps.repository.findInvoiceById.mockResolvedValue(buildInvoice({ status: InvoiceStatus.Posted }));
    deps.accountingJournalPosting.createAndPostJournalEntry.mockResolvedValue({ ok: false, reason: "Fiscal period closed" });

    await expect(
      postCreditNote(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          creditNoteUuid: creditNote.uuid,
          receivableAccountUuid: AR_ACCOUNT,
          revenueAccountUuid: REV_ACCOUNT,
        },
        deps,
      ),
    ).rejects.toThrow(CreditNotePostingFailedError);
  });

  it("applies a Posted Credit Note partially and sets Invoice status to PARTIALLY_PAID", async () => {
    const deps = createPriceListLineDeps();
    const creditNote = buildCreditNote({ status: CreditNoteStatus.Posted, totalAmount: "118.0000" });
    const invoice = buildInvoice({ status: InvoiceStatus.Posted, totalAmount: "708.0000", paidAmount: "0.0000", creditedAmount: "0.0000" });
    deps.repository.findCreditNoteByUuid.mockResolvedValue(creditNote);
    deps.repository.findInvoiceById.mockResolvedValue(invoice);
    deps.repository.updateCreditNote.mockImplementation(async (_t, _u, props) =>
      buildCreditNote({ ...creditNote, status: props.status, appliedAt: props.appliedAt }),
    );

    const applied = await applyCreditNote({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, creditNoteUuid: creditNote.uuid }, deps);

    expect(applied.status).toBe(CreditNoteStatus.Applied);
    expect(deps.repository.updateInvoice).toHaveBeenCalledWith(
      TENANT_ID,
      invoice.uuid,
      expect.objectContaining({ creditedAmount: "118.0000", status: InvoiceStatus.PartiallyPaid }),
      "fake-tx",
    );
  });

  it("applies a Posted Credit Note that settles the Invoice fully and marks it PAID", async () => {
    const deps = createPriceListLineDeps();
    const creditNote = buildCreditNote({ status: CreditNoteStatus.Posted, totalAmount: "108.0000" });
    const invoice = buildInvoice({
      status: InvoiceStatus.PartiallyPaid,
      totalAmount: "708.0000",
      paidAmount: "600.0000",
      creditedAmount: "0.0000",
    });
    deps.repository.findCreditNoteByUuid.mockResolvedValue(creditNote);
    deps.repository.findInvoiceById.mockResolvedValue(invoice);
    deps.repository.updateCreditNote.mockImplementation(async (_t, _u, props) =>
      buildCreditNote({ ...creditNote, status: props.status, appliedAt: props.appliedAt }),
    );

    await applyCreditNote({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, creditNoteUuid: creditNote.uuid }, deps);

    expect(deps.repository.updateInvoice).toHaveBeenCalledWith(
      TENANT_ID,
      invoice.uuid,
      expect.objectContaining({ creditedAmount: "108.0000", status: InvoiceStatus.Paid }),
      "fake-tx",
    );
  });

  it("rejects applying a Draft Credit Note", async () => {
    const deps = createPriceListLineDeps();
    deps.repository.findCreditNoteByUuid.mockResolvedValue(buildCreditNote({ status: CreditNoteStatus.Draft }));

    await expect(
      applyCreditNote({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, creditNoteUuid: buildCreditNote().uuid }, deps),
    ).rejects.toThrow(InvalidCreditNoteStatusTransitionError);
  });

  it("throws CreditNoteNotFoundError when missing and enforces AUTHZ-003 permission checks", async () => {
    const deps = createPriceListLineDeps();
    deps.repository.findCreditNoteByUuid.mockResolvedValue(null);
    await expect(getCreditNote({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, creditNoteUuid: "missing" }, deps)).rejects.toThrow(
      CreditNoteNotFoundError,
    );

    deps.authorizationPermissionCheck = createFakeAuthorizationPermissionCheckContract([]);
    await expect(
      listCreditNotesByCompany({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, companyUuid: buildCreditNote().companyUuid }, deps),
    ).rejects.toThrow(PermissionDeniedError);
  });
});
