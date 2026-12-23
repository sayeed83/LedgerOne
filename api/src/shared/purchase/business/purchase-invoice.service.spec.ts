import {
  createPurchaseInvoice,
  getPurchaseInvoice,
  listPurchaseInvoicesByCompany,
  matchPurchaseInvoice,
  postPurchaseInvoice,
} from "./purchase-invoice.service";
import { GoodsReceiptStatus } from "../domain/enums/goods-receipt-status.enum";
import { ItcEligibility } from "../domain/enums/itc-eligibility.enum";
import { PurchaseInvoiceStatus } from "../domain/enums/purchase-invoice-status.enum";
import { PurchaseOrderStatus } from "../domain/enums/purchase-order-status.enum";
import {
  PermissionDeniedError,
  PurchaseInvoiceAlreadyExistsError,
  PurchaseInvoiceNotFoundError,
  PurchaseInvoiceNotMatchedError,
  PurchaseInvoicePostingFailedError,
} from "../domain/errors/purchase.errors";
import {
  ACTOR_USER_UUID,
  buildGoodsReceipt,
  buildGoodsReceiptLine,
  buildPurchaseInvoice,
  buildPurchaseInvoiceLine,
  buildPurchaseOrder,
  buildPurchaseOrderLine,
  buildVendor,
  createPurchaseDeps,
} from "./test-support/fixtures";

const TENANT_ID = 1n;
const day = (iso: string) => new Date(`${iso}T00:00:00.000Z`);
const INV_ACC = "00000000-0000-0000-0000-000000000301";
const TAX_ACC = "00000000-0000-0000-0000-000000000302";
const AP_ACC = "00000000-0000-0000-0000-000000000303";
const TAX_PAYABLE_ACC = "00000000-0000-0000-0000-000000000304";

describe("Purchase Invoice service (Ch.58, PIV-001–PIV-004, PO-004, ADR-021)", () => {
  it("computes totals & Net-45 due date (Example 58.11: 500 * $0.05 = $25 + $4.50 = $29.50)", async () => {
    const deps = createPurchaseDeps();
    const poLine = buildPurchaseOrderLine({ quantityOrdered: "500.000000", unitPrice: "0.0500" });
    const po = buildPurchaseOrder({ status: PurchaseOrderStatus.Received, lines: [poLine] });
    const grn = buildGoodsReceipt({ status: GoodsReceiptStatus.Accepted });
    const vendor = buildVendor({ paymentTerms: "Net-45" });

    deps.repository.findPurchaseOrderByUuid.mockResolvedValue(po);
    deps.repository.findGoodsReceiptByUuid.mockResolvedValue(grn);
    deps.repository.findPurchaseInvoiceByNumber.mockResolvedValue(null);
    deps.repository.findVendorById.mockResolvedValue(vendor);
    deps.repository.createPurchaseInvoice.mockImplementation(async (_t, props) => buildPurchaseInvoice({ ...props }));

    const inv = await createPurchaseInvoice(
      {
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        purchaseOrderUuid: po.uuid,
        goodsReceiptUuid: grn.uuid,
        invoiceNumber: "PINV-2027-001",
        postingDate: day("2027-03-06"),
        lines: [{ purchaseOrderLineUuid: poLine.uuid, quantity: "500", unitPrice: "0.05", taxRate: "18" }],
      },
      deps,
    );

    expect(inv.subtotalAmount).toBe("25.0000");
    expect(inv.taxAmount).toBe("4.5000");
    expect(inv.totalAmount).toBe("29.5000");
    expect(inv.dueDate.toISOString().slice(0, 10)).toBe("2027-04-20");

    deps.repository.findPurchaseInvoiceByNumber.mockResolvedValue(buildPurchaseInvoice());
    await expect(
      createPurchaseInvoice(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          purchaseOrderUuid: po.uuid,
          invoiceNumber: "PINV-2027-001",
          postingDate: day("2027-03-06"),
          lines: [{ purchaseOrderLineUuid: poLine.uuid, quantity: "1", unitPrice: "0.05" }],
        },
        deps,
      ),
    ).rejects.toThrow(PurchaseInvoiceAlreadyExistsError);
  });

  it("passes three-way match -> MATCHED when PO, GRN, and Invoice reconcile (PO-004, PIV-001)", async () => {
    const deps = createPurchaseDeps();
    const poLine = buildPurchaseOrderLine({ id: 21n, quantityOrdered: "500.000000", quantityInvoiced: "0.000000", unitPrice: "0.0500" });
    const po = buildPurchaseOrder({ status: PurchaseOrderStatus.Received, lines: [poLine] });
    const grnLine = buildGoodsReceiptLine({ purchaseOrderLineId: 21n, quantityAccepted: "500.000000", unitCost: "0.0500" });
    const grn = buildGoodsReceipt({ status: GoodsReceiptStatus.Accepted, lines: [grnLine] });
    const inv = buildPurchaseInvoice({
      status: PurchaseInvoiceStatus.Draft,
      goodsReceiptId: grn.id,
      lines: [buildPurchaseInvoiceLine({ purchaseOrderLineId: 21n, quantity: "500.000000", unitPrice: "0.0500" })],
    });

    deps.repository.findPurchaseInvoiceByUuid.mockResolvedValue(inv);
    deps.repository.findPurchaseOrderById.mockResolvedValue(po);
    deps.repository.findGoodsReceiptById.mockResolvedValue(grn);
    deps.repository.updatePurchaseInvoice.mockImplementation(async (_t, _u, props) =>
      buildPurchaseInvoice({ ...inv, status: props.status, discrepancyNotes: props.discrepancyNotes }),
    );

    const matched = await matchPurchaseInvoice({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, purchaseInvoiceUuid: inv.uuid }, deps);
    expect(matched.status).toBe(PurchaseInvoiceStatus.Matched);
    expect(matched.discrepancyNotes).toBeNull();
  });

  it("flags DISCREPANCY on qty/price mismatch or missing GRN (PO-004)", async () => {
    const deps = createPurchaseDeps();
    const poLine = buildPurchaseOrderLine({ id: 21n, quantityOrdered: "500.000000", quantityInvoiced: "0.000000", unitPrice: "0.0500" });
    const po = buildPurchaseOrder({ status: PurchaseOrderStatus.Received, lines: [poLine] });
    const grnLine = buildGoodsReceiptLine({ purchaseOrderLineId: 21n, quantityAccepted: "400.000000", unitCost: "0.0500" });
    const grn = buildGoodsReceipt({ status: GoodsReceiptStatus.Accepted, lines: [grnLine] });
    const inv = buildPurchaseInvoice({
      status: PurchaseInvoiceStatus.Draft,
      goodsReceiptId: grn.id,
      lines: [buildPurchaseInvoiceLine({ purchaseOrderLineId: 21n, quantity: "450.000000", unitPrice: "0.0600" })],
    });

    deps.repository.findPurchaseInvoiceByUuid.mockResolvedValue(inv);
    deps.repository.findPurchaseOrderById.mockResolvedValue(po);
    deps.repository.findGoodsReceiptById.mockResolvedValue(grn);
    deps.repository.updatePurchaseInvoice.mockImplementation(async (_t, _u, props) =>
      buildPurchaseInvoice({ ...inv, status: props.status, discrepancyNotes: props.discrepancyNotes }),
    );

    const result = await matchPurchaseInvoice({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, purchaseInvoiceUuid: inv.uuid }, deps);
    expect(result.status).toBe(PurchaseInvoiceStatus.Discrepancy);
    expect(result.discrepancyNotes).toContain("exceeds GRN accepted qty");
    expect(result.discrepancyNotes).toContain("differs from PO price");
  });

  it("posts MATCHED invoice (Debit Inventory + Debit Tax Input, Credit AP) and closes PO (PIV-002)", async () => {
    const deps = createPurchaseDeps();
    const poLine = buildPurchaseOrderLine({ id: 21n, quantityOrdered: "500.000000", quantityReceived: "500.000000", quantityInvoiced: "0.000000" });
    const po = buildPurchaseOrder({ status: PurchaseOrderStatus.Received, lines: [poLine] });
    const inv = buildPurchaseInvoice({
      status: PurchaseInvoiceStatus.Matched,
      subtotalAmount: "25.0000",
      taxAmount: "4.5000",
      totalAmount: "29.5000",
      lines: [buildPurchaseInvoiceLine({ purchaseOrderLineId: 21n, quantity: "500.000000" })],
    });

    deps.repository.findPurchaseInvoiceByUuid.mockResolvedValue(inv);
    deps.repository.findPurchaseOrderById.mockResolvedValue(po);
    deps.repository.updatePurchaseInvoice.mockImplementation(async (_t, _u, props) =>
      buildPurchaseInvoice({ ...inv, status: props.status, journalEntryUuid: props.journalEntryUuid }),
    );

    const posted = await postPurchaseInvoice(
      {
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        purchaseInvoiceUuid: inv.uuid,
        inventoryOrExpenseAccountUuid: INV_ACC,
        payableAccountUuid: AP_ACC,
        taxInputAccountUuid: TAX_ACC,
      },
      deps,
    );

    expect(posted.status).toBe(PurchaseInvoiceStatus.Posted);
    expect(deps.accountingJournalPosting.createAndPostJournalEntry).toHaveBeenCalledWith(
      expect.objectContaining({
        lines: [
          { accountUuid: INV_ACC, debitAmount: "25.0000", creditAmount: "0" },
          { accountUuid: AP_ACC, debitAmount: "0", creditAmount: "29.5000" },
          { accountUuid: TAX_ACC, debitAmount: "4.5000", creditAmount: "0" },
        ],
      }),
    );
    expect(deps.repository.updatePurchaseOrder).toHaveBeenCalledWith(
      TENANT_ID,
      po.uuid,
      expect.objectContaining({ status: PurchaseOrderStatus.Closed }),
      undefined,
      "fake-tx",
    );
  });

  it("blocks posting unmatched invoice (PIV-001), enforces missing tax account, and AUTHZ-003", async () => {
    const deps = createPurchaseDeps();
    deps.repository.findPurchaseInvoiceByUuid.mockResolvedValue(buildPurchaseInvoice({ status: PurchaseInvoiceStatus.Discrepancy }));
    await expect(
      postPurchaseInvoice(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          purchaseInvoiceUuid: buildPurchaseInvoice().uuid,
          inventoryOrExpenseAccountUuid: INV_ACC,
          payableAccountUuid: AP_ACC,
        },
        deps,
      ),
    ).rejects.toThrow(PurchaseInvoiceNotMatchedError);

    deps.repository.findPurchaseInvoiceByUuid.mockResolvedValue(buildPurchaseInvoice({ status: PurchaseInvoiceStatus.Matched, taxAmount: "4.5000" }));
    deps.repository.findPurchaseOrderById.mockResolvedValue(buildPurchaseOrder());
    await expect(
      postPurchaseInvoice(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          purchaseInvoiceUuid: buildPurchaseInvoice().uuid,
          inventoryOrExpenseAccountUuid: INV_ACC,
          payableAccountUuid: AP_ACC,
        },
        deps,
      ),
    ).rejects.toThrow(PurchaseInvoicePostingFailedError);

    deps.repository.findPurchaseInvoiceByUuid.mockResolvedValue(null);
    await expect(getPurchaseInvoice({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, purchaseInvoiceUuid: "missing" }, deps)).rejects.toThrow(
      PurchaseInvoiceNotFoundError,
    );

    const noPerm = createPurchaseDeps([]);
    await expect(
      listPurchaseInvoicesByCompany({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, companyUuid: buildPurchaseInvoice().companyUuid }, noPerm),
    ).rejects.toThrow(PermissionDeniedError);
  });

  it("handles Reverse Charge (Ch.69, Example 69.11, RVC-001/RVC-002): AP excludes tax and posts 4-line self-assessed entry", async () => {
    const deps = createPurchaseDeps();
    const poLine = buildPurchaseOrderLine({ id: 31n, quantityOrdered: "1.000000", quantityReceived: "1.000000", quantityInvoiced: "0.000000", unitPrice: "10000.0000" });
    const po = buildPurchaseOrder({ status: PurchaseOrderStatus.Received, lines: [poLine] });
    const grn = buildGoodsReceipt({ status: GoodsReceiptStatus.Accepted });
    const vendor = buildVendor({ paymentTerms: "Net-30" });

    deps.repository.findPurchaseOrderByUuid.mockResolvedValue(po);
    deps.repository.findGoodsReceiptByUuid.mockResolvedValue(grn);
    deps.repository.findPurchaseInvoiceByNumber.mockResolvedValue(null);
    deps.repository.findVendorById.mockResolvedValue(vendor);
    deps.repository.createPurchaseInvoice.mockImplementation(async (_t, props) => buildPurchaseInvoice({ ...props }));

    const created = await createPurchaseInvoice(
      {
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        purchaseOrderUuid: po.uuid,
        goodsReceiptUuid: grn.uuid,
        invoiceNumber: "PINV-RVC-001",
        postingDate: day("2027-04-01"),
        isReverseCharge: true,
        lines: [{ purchaseOrderLineUuid: poLine.uuid, quantity: "1", unitPrice: "10000", taxRate: "18" }],
      },
      deps,
    );

    expect(created.isReverseCharge).toBe(true);
    expect(created.subtotalAmount).toBe("10000.0000");
    expect(created.taxAmount).toBe("1800.0000");
    expect(created.totalAmount).toBe("10000.0000");

    const matchedRvc = buildPurchaseInvoice({
      status: PurchaseInvoiceStatus.Matched,
      isReverseCharge: true,
      subtotalAmount: "10000.0000",
      taxAmount: "1800.0000",
      totalAmount: "10000.0000",
      lines: [buildPurchaseInvoiceLine({ purchaseOrderLineId: 31n, quantity: "1.000000", unitPrice: "10000.0000" })],
    });
    deps.repository.findPurchaseInvoiceByUuid.mockResolvedValue(matchedRvc);
    deps.repository.findPurchaseOrderById.mockResolvedValue(po);

    await expect(
      postPurchaseInvoice(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          purchaseInvoiceUuid: matchedRvc.uuid,
          inventoryOrExpenseAccountUuid: INV_ACC,
          payableAccountUuid: AP_ACC,
          taxInputAccountUuid: TAX_ACC,
        },
        deps,
      ),
    ).rejects.toThrow(PurchaseInvoicePostingFailedError);

    deps.repository.updatePurchaseInvoice.mockImplementation(async (_t, _u, props) =>
      buildPurchaseInvoice({ ...matchedRvc, status: props.status, journalEntryUuid: props.journalEntryUuid }),
    );
    const posted = await postPurchaseInvoice(
      {
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        purchaseInvoiceUuid: matchedRvc.uuid,
        inventoryOrExpenseAccountUuid: INV_ACC,
        payableAccountUuid: AP_ACC,
        taxInputAccountUuid: TAX_ACC,
        taxPayableAccountUuid: TAX_PAYABLE_ACC,
      },
      deps,
    );

    expect(posted.status).toBe(PurchaseInvoiceStatus.Posted);
    expect(deps.accountingJournalPosting.createAndPostJournalEntry).toHaveBeenCalledWith(
      expect.objectContaining({
        lines: [
          { accountUuid: INV_ACC, debitAmount: "10000.0000", creditAmount: "0" },
          { accountUuid: AP_ACC, debitAmount: "0", creditAmount: "10000.0000" },
          { accountUuid: TAX_ACC, debitAmount: "1800.0000", creditAmount: "0" },
          { accountUuid: TAX_PAYABLE_ACC, debitAmount: "0", creditAmount: "1800.0000" },
        ],
      }),
    );
  });

  it("handles Input Tax Credit (Ch.70, ITC-001–ITC-004, ADR-031): partial apportionment, ineligible absorption, and ITC-002 gate", async () => {
    const deps = createPurchaseDeps();
    const poLine = buildPurchaseOrderLine({ id: 41n, quantityOrdered: "1.000000", quantityReceived: "1.000000", quantityInvoiced: "0.000000", unitPrice: "1000.0000" });
    const po = buildPurchaseOrder({ status: PurchaseOrderStatus.Received, lines: [poLine] });
    const grn = buildGoodsReceipt({ status: GoodsReceiptStatus.Accepted });
    const vendor = buildVendor({ paymentTerms: "Net-30" });

    deps.repository.findPurchaseOrderByUuid.mockResolvedValue(po);
    deps.repository.findGoodsReceiptByUuid.mockResolvedValue(grn);
    deps.repository.findPurchaseInvoiceByNumber.mockResolvedValue(null);
    deps.repository.findVendorById.mockResolvedValue(vendor);
    deps.repository.createPurchaseInvoice.mockImplementation(async (_t, props) => buildPurchaseInvoice({ ...props }));

    // PARTIAL mixed-use 60% eligible on $1,000 + 18% GST ($180) -> $108 creditable, $72 absorbed into cost
    const partial = await createPurchaseInvoice(
      {
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        purchaseOrderUuid: po.uuid,
        goodsReceiptUuid: grn.uuid,
        invoiceNumber: "PINV-ITC-001",
        postingDate: day("2027-04-02"),
        itcEligibility: ItcEligibility.Partial,
        itcEligiblePercent: "60",
        taxInvoiceDocumentRef: "TAX-INV-9001",
        isTaxDocumentCompliant: true,
        lines: [{ purchaseOrderLineUuid: poLine.uuid, quantity: "1", unitPrice: "1000", taxRate: "18" }],
      },
      deps,
    );
    expect(partial.itcEligibility).toBe(ItcEligibility.Partial);
    expect(partial.itcEligiblePercent).toBe("60.0000");
    expect(partial.creditableTaxAmount).toBe("108.0000");
    expect(partial.totalAmount).toBe("1180.0000");

    // ITC-004 GL posting for PARTIAL
    const matchedPartial = buildPurchaseInvoice({
      ...partial,
      status: PurchaseInvoiceStatus.Matched,
      lines: [buildPurchaseInvoiceLine({ purchaseOrderLineId: 41n, quantity: "1.000000", unitPrice: "1000.0000" })],
    });
    deps.repository.findPurchaseInvoiceByUuid.mockResolvedValue(matchedPartial);
    deps.repository.findPurchaseOrderById.mockResolvedValue(po);
    deps.repository.updatePurchaseInvoice.mockImplementation(async (_t, _u, props) =>
      buildPurchaseInvoice({ ...matchedPartial, status: props.status, journalEntryUuid: props.journalEntryUuid }),
    );
    await postPurchaseInvoice(
      {
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        purchaseInvoiceUuid: matchedPartial.uuid,
        inventoryOrExpenseAccountUuid: INV_ACC,
        payableAccountUuid: AP_ACC,
        taxInputAccountUuid: TAX_ACC,
      },
      deps,
    );
    expect(deps.accountingJournalPosting.createAndPostJournalEntry).toHaveBeenLastCalledWith(
      expect.objectContaining({
        lines: [
          { accountUuid: INV_ACC, debitAmount: "1072.0000", creditAmount: "0" },
          { accountUuid: AP_ACC, debitAmount: "0", creditAmount: "1180.0000" },
          { accountUuid: TAX_ACC, debitAmount: "108.0000", creditAmount: "0" },
        ],
      }),
    );

    // INELIGIBLE absorbs 100% of tax into cost without requiring taxInputAccountUuid
    const matchedIneligible = buildPurchaseInvoice({
      status: PurchaseInvoiceStatus.Matched,
      subtotalAmount: "1000.0000",
      taxAmount: "180.0000",
      totalAmount: "1180.0000",
      itcEligibility: ItcEligibility.Ineligible,
      itcEligiblePercent: "0.0000",
      creditableTaxAmount: "0.0000",
      isTaxDocumentCompliant: false,
      lines: [buildPurchaseInvoiceLine({ purchaseOrderLineId: 41n, quantity: "1.000000", unitPrice: "1000.0000" })],
    });
    deps.repository.findPurchaseInvoiceByUuid.mockResolvedValue(matchedIneligible);
    await postPurchaseInvoice(
      {
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        purchaseInvoiceUuid: matchedIneligible.uuid,
        inventoryOrExpenseAccountUuid: INV_ACC,
        payableAccountUuid: AP_ACC,
      },
      deps,
    );
    expect(deps.accountingJournalPosting.createAndPostJournalEntry).toHaveBeenLastCalledWith(
      expect.objectContaining({
        lines: [
          { accountUuid: INV_ACC, debitAmount: "1180.0000", creditAmount: "0" },
          { accountUuid: AP_ACC, debitAmount: "0", creditAmount: "1180.0000" },
        ],
      }),
    );

    // ITC-002 blocks claiming ITC when tax document is non-compliant
    const nonCompliant = buildPurchaseInvoice({
      status: PurchaseInvoiceStatus.Matched,
      subtotalAmount: "1000.0000",
      taxAmount: "180.0000",
      totalAmount: "1180.0000",
      itcEligibility: ItcEligibility.Eligible,
      itcEligiblePercent: "100.0000",
      creditableTaxAmount: "180.0000",
      isTaxDocumentCompliant: false,
    });
    deps.repository.findPurchaseInvoiceByUuid.mockResolvedValue(nonCompliant);
    await expect(
      postPurchaseInvoice(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          purchaseInvoiceUuid: nonCompliant.uuid,
          inventoryOrExpenseAccountUuid: INV_ACC,
          payableAccountUuid: AP_ACC,
          taxInputAccountUuid: TAX_ACC,
        },
        deps,
      ),
    ).rejects.toThrow(PurchaseInvoicePostingFailedError);
  });
});
