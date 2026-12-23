import { applyDebitNote, createDebitNote, postDebitNote } from "./debit-note.service";
import { DEBIT_NOTE_PERMISSIONS } from "./debit-note-authorization";
import { DebitNoteReason } from "../domain/enums/debit-note-reason.enum";
import { DebitNoteStatus } from "../domain/enums/debit-note-status.enum";
import { PurchaseInvoiceStatus } from "../domain/enums/purchase-invoice-status.enum";
import {
  DebitNoteExceedsInvoiceBalanceError,
  DebitNoteInvoiceNotEligibleError,
  DebitNotePostingFailedError,
  DebitNoteQuantityExceedsInvoiceLineError,
  InvalidDebitNoteStatusTransitionError,
  PermissionDeniedError,
} from "../domain/errors/purchase.errors";
import {
  ACTOR_USER_UUID,
  buildDebitNote,
  buildPurchaseInvoice,
  buildPurchaseInvoiceLine,
  createPurchaseDeps,
} from "./test-support/fixtures";

const TENANT_ID = 1n;
const POSTING_DATE = new Date("2027-03-08T00:00:00.000Z");
const PAYABLE_ACCOUNT = "00000000-0000-0000-0000-00000000aa02";
const INVENTORY_ACCOUNT = "00000000-0000-0000-0000-00000000aa01";
const TAX_INPUT_ACCOUNT = "00000000-0000-0000-0000-00000000aa03";

describe("debit-note.service (Ch.59, ADR-022)", () => {
  it("creates a Draft Debit Note matching Handbook Example 59.11 (50 x 0.05 = 2.50 + 18% GST 0.45 = 2.95)", async () => {
    const deps = createPurchaseDeps([DEBIT_NOTE_PERMISSIONS.create]);
    const invLine = buildPurchaseInvoiceLine({ quantity: "500.000000", unitPrice: "0.0500", taxRate: "18.0000" });
    const inv = buildPurchaseInvoice({
      status: PurchaseInvoiceStatus.Posted,
      totalAmount: "29.5000",
      paidAmount: "0.0000",
      debitedAmount: "0.0000",
      lines: [invLine],
    });
    deps.repository.findPurchaseInvoiceByUuid.mockResolvedValue(inv);
    deps.repository.findDebitNoteByNumber.mockResolvedValue(null);
    deps.repository.createDebitNote.mockImplementation(async (_t, props, lines) =>
      buildDebitNote({
        subtotalAmount: props.subtotalAmount,
        taxAmount: props.taxAmount,
        totalAmount: props.totalAmount,
        reason: props.reason,
        lines: lines.map((l, idx) => ({
          id: BigInt(idx + 51),
          uuid: `00000000-0000-0000-0000-00000000251${idx + 1}`,
          tenantId: TENANT_ID,
          debitNoteId: 50n,
          purchaseInvoiceLineId: l.purchaseInvoiceLineId ?? null,
          productUuid: l.productUuid,
          quantity: l.quantity,
          unitPrice: l.unitPrice,
          lineSubtotal: l.lineSubtotal,
          taxRate: l.taxRate,
          taxAmount: l.taxAmount,
          lineTotal: l.lineTotal,
          description: l.description ?? null,
          createdAt: POSTING_DATE,
          updatedAt: POSTING_DATE,
          createdBy: null,
          updatedBy: null,
          deletedAt: null,
        })),
      }),
    );

    const dn = await createDebitNote(
      {
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        purchaseInvoiceUuid: inv.uuid,
        debitNoteNumber: "DBN-2027-001",
        postingDate: POSTING_DATE,
        reason: DebitNoteReason.ShortageClaim,
        lines: [{ purchaseInvoiceLineUuid: invLine.uuid, quantity: "50" }],
      },
      deps,
    );

    expect(dn.subtotalAmount).toBe("2.5000");
    expect(dn.taxAmount).toBe("0.4500");
    expect(dn.totalAmount).toBe("2.9500");
    expect(dn.status).toBe(DebitNoteStatus.Draft);
  });

  it("rejects Draft creation when Purchase Invoice is not POSTED/PARTIALLY_PAID (DBN-001)", async () => {
    const deps = createPurchaseDeps([DEBIT_NOTE_PERMISSIONS.create]);
    deps.repository.findPurchaseInvoiceByUuid.mockResolvedValue(
      buildPurchaseInvoice({ status: PurchaseInvoiceStatus.Draft }),
    );

    await expect(
      createDebitNote(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          purchaseInvoiceUuid: "00000000-0000-0000-0000-000000002410",
          debitNoteNumber: "DBN-2027-002",
          postingDate: POSTING_DATE,
          reason: DebitNoteReason.PriceCorrection,
          lines: [{ productUuid: "00000000-0000-0000-0000-000000000500", quantity: "10", unitPrice: "0.05" }],
        },
        deps,
      ),
    ).rejects.toBeInstanceOf(DebitNoteInvoiceNotEligibleError);
  });

  it("rejects line quantity exceeding Purchase Invoice line quantity (DBN-003)", async () => {
    const deps = createPurchaseDeps([DEBIT_NOTE_PERMISSIONS.create]);
    const invLine = buildPurchaseInvoiceLine({ quantity: "500.000000" });
    const inv = buildPurchaseInvoice({ status: PurchaseInvoiceStatus.Posted, lines: [invLine] });
    deps.repository.findPurchaseInvoiceByUuid.mockResolvedValue(inv);
    deps.repository.findDebitNoteByNumber.mockResolvedValue(null);

    await expect(
      createDebitNote(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          purchaseInvoiceUuid: inv.uuid,
          debitNoteNumber: "DBN-2027-003",
          postingDate: POSTING_DATE,
          reason: DebitNoteReason.PurchaseReturn,
          lines: [{ purchaseInvoiceLineUuid: invLine.uuid, quantity: "501" }],
        },
        deps,
      ),
    ).rejects.toBeInstanceOf(DebitNoteQuantityExceedsInvoiceLineError);
  });

  it("rejects Debit Note total exceeding remaining Invoice balance (DBN-001)", async () => {
    const deps = createPurchaseDeps([DEBIT_NOTE_PERMISSIONS.create]);
    const invLine = buildPurchaseInvoiceLine({ quantity: "500.000000", unitPrice: "0.0500", taxRate: "18.0000" });
    const inv = buildPurchaseInvoice({
      status: PurchaseInvoiceStatus.PartiallyPaid,
      totalAmount: "29.5000",
      paidAmount: "28.0000",
      debitedAmount: "0.0000",
      lines: [invLine],
    });
    deps.repository.findPurchaseInvoiceByUuid.mockResolvedValue(inv);
    deps.repository.findDebitNoteByNumber.mockResolvedValue(null);

    await expect(
      createDebitNote(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          purchaseInvoiceUuid: inv.uuid,
          debitNoteNumber: "DBN-2027-004",
          postingDate: POSTING_DATE,
          reason: DebitNoteReason.ShortageClaim,
          lines: [{ purchaseInvoiceLineUuid: invLine.uuid, quantity: "50" }],
        },
        deps,
      ),
    ).rejects.toBeInstanceOf(DebitNoteExceedsInvoiceBalanceError);
  });

  it("posts a Draft Debit Note with reversing AP Journal Entry lines (DBN-002)", async () => {
    const deps = createPurchaseDeps([DEBIT_NOTE_PERMISSIONS.post]);
    const dn = buildDebitNote({ status: DebitNoteStatus.Draft });
    const inv = buildPurchaseInvoice({ status: PurchaseInvoiceStatus.Posted });
    deps.repository.findDebitNoteByUuid.mockResolvedValue(dn);
    deps.repository.findPurchaseInvoiceById.mockResolvedValue(inv);
    deps.repository.updateDebitNote.mockImplementation(async (_t, _u, props) =>
      buildDebitNote({ ...dn, status: props.status, journalEntryUuid: props.journalEntryUuid }),
    );

    const posted = await postDebitNote(
      {
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        debitNoteUuid: dn.uuid,
        payableAccountUuid: PAYABLE_ACCOUNT,
        inventoryOrExpenseAccountUuid: INVENTORY_ACCOUNT,
        taxInputAccountUuid: TAX_INPUT_ACCOUNT,
      },
      deps,
    );

    expect(posted.status).toBe(DebitNoteStatus.Posted);
    expect(deps.accountingJournalPosting.createAndPostJournalEntry).toHaveBeenCalledWith(
      expect.objectContaining({
        lines: [
          { accountUuid: PAYABLE_ACCOUNT, debitAmount: "2.9500", creditAmount: "0" },
          { accountUuid: INVENTORY_ACCOUNT, debitAmount: "0", creditAmount: "2.5000" },
          { accountUuid: TAX_INPUT_ACCOUNT, debitAmount: "0", creditAmount: "0.4500" },
        ],
      }),
    );
  });

  it("requires taxInputAccountUuid when posting a Debit Note with taxAmount > 0 (DBN-002)", async () => {
    const deps = createPurchaseDeps([DEBIT_NOTE_PERMISSIONS.post]);
    deps.repository.findDebitNoteByUuid.mockResolvedValue(buildDebitNote({ taxAmount: "0.4500" }));
    deps.repository.findPurchaseInvoiceById.mockResolvedValue(buildPurchaseInvoice({ status: PurchaseInvoiceStatus.Posted }));

    await expect(
      postDebitNote(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          debitNoteUuid: "00000000-0000-0000-0000-000000002510",
          payableAccountUuid: PAYABLE_ACCOUNT,
          inventoryOrExpenseAccountUuid: INVENTORY_ACCOUNT,
        },
        deps,
      ),
    ).rejects.toBeInstanceOf(DebitNotePostingFailedError);
  });

  it("applies a Posted Debit Note partially (POSTED -> PARTIALLY_PAID) and fully (PARTIALLY_PAID -> PAID)", async () => {
    const deps = createPurchaseDeps([DEBIT_NOTE_PERMISSIONS.apply]);
    const dn = buildDebitNote({ status: DebitNoteStatus.Posted, totalAmount: "2.9500" });
    const inv = buildPurchaseInvoice({
      status: PurchaseInvoiceStatus.Posted,
      totalAmount: "29.5000",
      paidAmount: "0.0000",
      debitedAmount: "0.0000",
    });
    deps.repository.findDebitNoteByUuid.mockResolvedValue(dn);
    deps.repository.findPurchaseInvoiceById.mockResolvedValue(inv);
    deps.repository.updateDebitNote.mockImplementation(async (_t, _u, props) =>
      buildDebitNote({ ...dn, status: props.status, appliedAt: props.appliedAt }),
    );

    const partial = await applyDebitNote({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, debitNoteUuid: dn.uuid }, deps);
    expect(partial.status).toBe(DebitNoteStatus.Applied);
    expect(deps.repository.updatePurchaseInvoice).toHaveBeenCalledWith(
      TENANT_ID,
      inv.uuid,
      expect.objectContaining({ debitedAmount: "2.9500", status: PurchaseInvoiceStatus.PartiallyPaid }),
      "fake-tx",
    );

    deps.repository.findPurchaseInvoiceById.mockResolvedValue(
      buildPurchaseInvoice({
        status: PurchaseInvoiceStatus.PartiallyPaid,
        totalAmount: "29.5000",
        paidAmount: "26.5500",
        debitedAmount: "0.0000",
      }),
    );
    await applyDebitNote({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, debitNoteUuid: dn.uuid }, deps);
    expect(deps.repository.updatePurchaseInvoice).toHaveBeenLastCalledWith(
      TENANT_ID,
      inv.uuid,
      expect.objectContaining({ debitedAmount: "2.9500", status: PurchaseInvoiceStatus.Paid }),
      "fake-tx",
    );
  });

  it("rejects applying a Draft Debit Note and enforces AUTHZ-003 permission checks", async () => {
    const deps = createPurchaseDeps([DEBIT_NOTE_PERMISSIONS.apply]);
    deps.repository.findDebitNoteByUuid.mockResolvedValue(buildDebitNote({ status: DebitNoteStatus.Draft }));
    await expect(
      applyDebitNote({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, debitNoteUuid: "00000000-0000-0000-0000-000000002510" }, deps),
    ).rejects.toBeInstanceOf(InvalidDebitNoteStatusTransitionError);

    const deniedDeps = createPurchaseDeps([]);
    await expect(
      applyDebitNote({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, debitNoteUuid: "00000000-0000-0000-0000-000000002510" }, deniedDeps),
    ).rejects.toBeInstanceOf(PermissionDeniedError);
  });
});
