import {
  approveSalesReturn,
  completeSalesReturn,
  createSalesReturn,
  getSalesReturn,
  inspectSalesReturn,
  listSalesReturnsByCompany,
  receiveSalesReturn,
} from "./sales-return.service";
import { CreditNoteReason } from "../domain/enums/credit-note-reason.enum";
import { InvoiceStatus } from "../domain/enums/invoice-status.enum";
import { SalesReturnStatus } from "../domain/enums/sales-return-status.enum";
import {
  CreditNoteExceedsInvoiceBalanceError,
  InvalidSalesReturnStatusTransitionError,
  PermissionDeniedError,
  SalesReturnAlreadyExistsError,
  SalesReturnInspectionMismatchError,
  SalesReturnInvoiceNotEligibleError,
  SalesReturnNotFoundError,
  SalesReturnQuantityExceedsRemainingError,
  SalesReturnRestockFailedError,
} from "../domain/errors/sales.errors";
import {
  ACTOR_USER_UUID,
  buildCreditNote,
  buildInvoice,
  buildInvoiceLine,
  buildSalesReturn,
  buildSalesReturnLine,
  createFakeAuthorizationPermissionCheckContract,
  createPriceListLineDeps,
} from "./test-support/fixtures";

const TENANT_ID = 1n;
const WAREHOUSE_UUID = "00000000-0000-0000-0000-000000000600";
const day = (iso: string) => new Date(`${iso}T00:00:00.000Z`);

describe("Sales Return service (Ch.52, SRT-001–SRT-003, ADR-015)", () => {
  it("creates a REQUESTED Sales Return against a Posted Invoice (SRT-001)", async () => {
    const deps = createPriceListLineDeps();
    const invoiceLine = buildInvoiceLine({ quantity: "100.000000" });
    const invoice = buildInvoice({ status: InvoiceStatus.Posted, lines: [invoiceLine] });
    deps.repository.findInvoiceByUuid.mockResolvedValue(invoice);
    deps.repository.findSalesReturnByNumber.mockResolvedValue(null);
    deps.repository.listSalesReturnsByInvoice.mockResolvedValue([]);
    deps.repository.createSalesReturn.mockImplementation(async (_t, props) => buildSalesReturn({ ...props }));

    const created = await createSalesReturn(
      {
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        invoiceUuid: invoice.uuid,
        warehouseUuid: WAREHOUSE_UUID,
        returnNumber: "RMA-2027-001",
        returnDate: day("2027-02-22"),
        lines: [{ invoiceLineUuid: invoiceLine.uuid, quantityReturned: "50" }],
      },
      deps,
    );

    expect(created.status).toBe(SalesReturnStatus.Requested);
    expect(deps.repository.createSalesReturn).toHaveBeenCalledTimes(1);
  });

  it("rejects creating a Sales Return exceeding invoiced qty net of prior returns (SRT-001)", async () => {
    const deps = createPriceListLineDeps();
    const invoiceLine = buildInvoiceLine({ id: 110n, quantity: "60.000000" });
    const invoice = buildInvoice({ status: InvoiceStatus.Posted, lines: [invoiceLine] });
    const prior = buildSalesReturn({
      lines: [buildSalesReturnLine({ invoiceLineId: 110n, quantityReturned: "45.000000" })],
    });
    deps.repository.findInvoiceByUuid.mockResolvedValue(invoice);
    deps.repository.findSalesReturnByNumber.mockResolvedValue(null);
    deps.repository.listSalesReturnsByInvoice.mockResolvedValue([prior]);

    await expect(
      createSalesReturn(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          invoiceUuid: invoice.uuid,
          warehouseUuid: WAREHOUSE_UUID,
          returnNumber: "RMA-2027-002",
          returnDate: day("2027-02-22"),
          lines: [{ invoiceLineUuid: invoiceLine.uuid, quantityReturned: "20" }],
        },
        deps,
      ),
    ).rejects.toThrow(SalesReturnQuantityExceedsRemainingError);
  });

  it("rejects Draft Invoice and duplicate return numbers", async () => {
    const deps = createPriceListLineDeps();
    const invoice = buildInvoice({ status: InvoiceStatus.Draft });
    deps.repository.findInvoiceByUuid.mockResolvedValue(invoice);

    await expect(
      createSalesReturn(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          invoiceUuid: invoice.uuid,
          warehouseUuid: WAREHOUSE_UUID,
          returnNumber: "RMA-2027-003",
          returnDate: day("2027-02-22"),
          lines: [{ invoiceLineUuid: invoice.lines[0]!.uuid, quantityReturned: "1" }],
        },
        deps,
      ),
    ).rejects.toThrow(SalesReturnInvoiceNotEligibleError);

    deps.repository.findInvoiceByUuid.mockResolvedValue(buildInvoice({ status: InvoiceStatus.Posted }));
    deps.repository.findSalesReturnByNumber.mockResolvedValue(buildSalesReturn());
    await expect(
      createSalesReturn(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          invoiceUuid: invoice.uuid,
          warehouseUuid: WAREHOUSE_UUID,
          returnNumber: "RMA-2027-001",
          returnDate: day("2027-02-22"),
          lines: [{ invoiceLineUuid: invoice.lines[0]!.uuid, quantityReturned: "1" }],
        },
        deps,
      ),
    ).rejects.toThrow(SalesReturnAlreadyExistsError);
  });

  it("progresses REQUESTED -> APPROVED -> RECEIVED and enforces transition guards", async () => {
    const deps = createPriceListLineDeps();
    deps.repository.findSalesReturnByUuid.mockResolvedValue(buildSalesReturn({ status: SalesReturnStatus.Requested }));
    deps.repository.updateSalesReturn.mockImplementation(async (_t, _u, props) => buildSalesReturn({ status: props.status }));

    const approved = await approveSalesReturn({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, salesReturnUuid: buildSalesReturn().uuid }, deps);
    expect(approved.status).toBe(SalesReturnStatus.Approved);

    await expect(
      receiveSalesReturn({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, salesReturnUuid: buildSalesReturn().uuid }, deps),
    ).rejects.toThrow(InvalidSalesReturnStatusTransitionError);

    deps.repository.findSalesReturnByUuid.mockResolvedValue(buildSalesReturn({ status: SalesReturnStatus.Approved }));
    const received = await receiveSalesReturn({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, salesReturnUuid: buildSalesReturn().uuid }, deps);
    expect(received.status).toBe(SalesReturnStatus.Received);
  });

  it("supports partial-condition inspection (§52.12) and rejects mismatched totals", async () => {
    const deps = createPriceListLineDeps();
    const line = buildSalesReturnLine({ quantityReturned: "50.000000" });
    const ret = buildSalesReturn({ status: SalesReturnStatus.Received, lines: [line] });
    deps.repository.findSalesReturnByUuid.mockResolvedValue(ret);
    deps.repository.updateSalesReturn.mockImplementation(async (_t, _u, props) => buildSalesReturn({ status: props.status }));

    await expect(
      inspectSalesReturn(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          salesReturnUuid: ret.uuid,
          lines: [{ salesReturnLineUuid: line.uuid, quantityResalable: "30", quantityDamaged: "15" }],
        },
        deps,
      ),
    ).rejects.toThrow(SalesReturnInspectionMismatchError);

    const inspected = await inspectSalesReturn(
      {
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        salesReturnUuid: ret.uuid,
        lines: [{ salesReturnLineUuid: line.uuid, quantityResalable: "35", quantityDamaged: "15", inspectionNotes: "15 crushed" }],
      },
      deps,
    );

    expect(inspected.status).toBe(SalesReturnStatus.Inspected);
    expect(deps.repository.updateSalesReturnLineInspection).toHaveBeenCalledWith(
      TENANT_ID,
      line.uuid,
      "35",
      "15",
      "15 crushed",
      "fake-tx",
    );
  });

  it("completes return: restocks only resalable qty (SRT-002) and generates linked Credit Note (SRT-003)", async () => {
    const deps = createPriceListLineDeps();
    const invoiceLine = buildInvoiceLine({ id: 110n, quantity: "600.000000", unitPrice: "0.0600", taxRate: "18.0000" });
    const invoice = buildInvoice({
      status: InvoiceStatus.Posted,
      subtotalAmount: "36.0000",
      taxAmount: "6.4800",
      totalAmount: "42.4800",
      paidAmount: "0.0000",
      creditedAmount: "0.0000",
      lines: [invoiceLine],
    });
    const line = buildSalesReturnLine({
      invoiceLineId: 110n,
      quantityReturned: "50.000000",
      quantityResalable: "35.000000",
      quantityDamaged: "15.000000",
    });
    const ret = buildSalesReturn({ status: SalesReturnStatus.Inspected, lines: [line] });
    const generatedCn = buildCreditNote({ uuid: "00000000-0000-0000-0000-000000009999" });

    deps.repository.findSalesReturnByUuid.mockResolvedValue(ret);
    deps.repository.findInvoiceById.mockResolvedValue(invoice);
    deps.repository.createCreditNote.mockResolvedValue(generatedCn);
    deps.repository.updateSalesReturn.mockImplementation(async (_t, _u, props) =>
      buildSalesReturn({ ...ret, status: props.status, creditNoteUuid: props.creditNoteUuid }),
    );

    const completed = await completeSalesReturn(
      { tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, salesReturnUuid: ret.uuid, creditNoteNumber: "CRN-RET-001" },
      deps,
    );

    expect(completed.status).toBe(SalesReturnStatus.Completed);
    expect(completed.creditNoteUuid).toBe(generatedCn.uuid);
    expect(deps.inventoryStockReservation.receiveReturnedStock).toHaveBeenCalledWith(
      expect.objectContaining({ quantity: "35.000000", warehouseUuid: line.warehouseUuid }),
    );
    expect(deps.repository.setSalesReturnLineStockMovement).toHaveBeenCalledWith(
      TENANT_ID,
      line.uuid,
      "00000000-0000-0000-0000-000000001001",
      "fake-tx",
    );
    expect(deps.repository.createCreditNote).toHaveBeenCalledWith(
      TENANT_ID,
      expect.objectContaining({
        salesReturnUuid: ret.uuid,
        creditNoteNumber: "CRN-RET-001",
        reason: CreditNoteReason.SalesReturn,
        subtotalAmount: "3.0000",
        taxAmount: "0.5400",
        totalAmount: "3.5400",
      }),
      expect.any(Array),
      "fake-tx",
    );
  });

  it("skips restocking when all units are damaged (SRT-002) and fails loudly if Credit Note exceeds remaining balance", async () => {
    const deps = createPriceListLineDeps();
    const invoiceLine = buildInvoiceLine({ id: 110n, quantity: "50.000000", unitPrice: "10.0000", taxRate: "0.0000" });
    const invoice = buildInvoice({
      status: InvoiceStatus.PartiallyPaid,
      totalAmount: "500.0000",
      paidAmount: "450.0000",
      creditedAmount: "0.0000",
      lines: [invoiceLine],
    });
    const line = buildSalesReturnLine({ invoiceLineId: 110n, quantityReturned: "10.000000", quantityResalable: "0.000000", quantityDamaged: "10.000000" });
    const ret = buildSalesReturn({ status: SalesReturnStatus.Inspected, lines: [line] });

    deps.repository.findSalesReturnByUuid.mockResolvedValue(ret);
    deps.repository.findInvoiceById.mockResolvedValue(invoice);
    await expect(
      completeSalesReturn({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, salesReturnUuid: ret.uuid, creditNoteNumber: "CRN-X" }, deps),
    ).rejects.toThrow(CreditNoteExceedsInvoiceBalanceError);
    expect(deps.inventoryStockReservation.receiveReturnedStock).not.toHaveBeenCalled();

    // Now with sufficient balance and 0 resalable units -> completes without restocking
    deps.repository.findInvoiceById.mockResolvedValue(
      buildInvoice({ status: InvoiceStatus.Posted, totalAmount: "500.0000", paidAmount: "0.0000", creditedAmount: "0.0000", lines: [invoiceLine] }),
    );
    deps.repository.createCreditNote.mockResolvedValue(buildCreditNote());
    deps.repository.updateSalesReturn.mockImplementation(async (_t, _u, props) => buildSalesReturn({ status: props.status }));

    await completeSalesReturn({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, salesReturnUuid: ret.uuid, creditNoteNumber: "CRN-DMG" }, deps);
    expect(deps.inventoryStockReservation.receiveReturnedStock).not.toHaveBeenCalled();
  });

  it("maps Inventory restock failures to SalesReturnRestockFailedError and enforces AUTHZ-003", async () => {
    const deps = createPriceListLineDeps();
    const invoiceLine = buildInvoiceLine({ id: 110n, quantity: "50.000000", unitPrice: "10.0000", taxRate: "0.0000" });
    const line = buildSalesReturnLine({ invoiceLineId: 110n, quantityReturned: "10.000000", quantityResalable: "10.000000", quantityDamaged: "0.000000" });
    const ret = buildSalesReturn({ status: SalesReturnStatus.Inspected, lines: [line] });
    deps.repository.findSalesReturnByUuid.mockResolvedValue(ret);
    deps.repository.findInvoiceById.mockResolvedValue(
      buildInvoice({ status: InvoiceStatus.Posted, totalAmount: "500.0000", paidAmount: "0.0000", creditedAmount: "0.0000", lines: [invoiceLine] }),
    );
    deps.inventoryStockReservation.receiveReturnedStock.mockResolvedValue({ ok: false, reason: "STOCK_NOT_FOUND" });

    await expect(
      completeSalesReturn({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, salesReturnUuid: ret.uuid, creditNoteNumber: "CRN-F" }, deps),
    ).rejects.toThrow(SalesReturnRestockFailedError);

    deps.repository.findSalesReturnByUuid.mockResolvedValue(null);
    await expect(getSalesReturn({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, salesReturnUuid: "missing" }, deps)).rejects.toThrow(
      SalesReturnNotFoundError,
    );

    deps.authorizationPermissionCheck = createFakeAuthorizationPermissionCheckContract([]);
    await expect(
      listSalesReturnsByCompany({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, companyUuid: ret.companyUuid }, deps),
    ).rejects.toThrow(PermissionDeniedError);
  });
});
