import { completePurchaseReturn, createPurchaseReturn, shipPurchaseReturn } from "./purchase-return.service";
import { PURCHASE_RETURN_PERMISSIONS } from "./purchase-return-authorization";
import { DebitNoteReason } from "../domain/enums/debit-note-reason.enum";
import { GoodsReceiptStatus } from "../domain/enums/goods-receipt-status.enum";
import { PurchaseInvoiceStatus } from "../domain/enums/purchase-invoice-status.enum";
import { PurchaseReturnReason } from "../domain/enums/purchase-return-reason.enum";
import { PurchaseReturnStatus } from "../domain/enums/purchase-return-status.enum";
import {
  InvalidPurchaseReturnStatusTransitionError,
  PermissionDeniedError,
  PurchaseReturnInvoiceRequiredError,
  PurchaseReturnQuantityExceedsRemainingError,
  PurchaseReturnReceiptNotEligibleError,
  PurchaseReturnStockIssueFailedError,
} from "../domain/errors/purchase.errors";
import {
  ACTOR_USER_UUID,
  buildDebitNote,
  buildGoodsReceipt,
  buildGoodsReceiptLine,
  buildPurchaseInvoice,
  buildPurchaseInvoiceLine,
  buildPurchaseOrder,
  buildPurchaseReturn,
  buildPurchaseReturnLine,
  createPurchaseDeps,
} from "./test-support/fixtures";

const TENANT_ID = 1n;
const RETURN_DATE = new Date("2027-03-09T00:00:00.000Z");

describe("purchase-return.service (Ch.60, ADR-023)", () => {
  it("initiates a Purchase Return against an Accepted Goods Receipt copying unitCost (PRT-001/PRT-002)", async () => {
    const deps = createPurchaseDeps([PURCHASE_RETURN_PERMISSIONS.create]);
    const grnLine = buildGoodsReceiptLine({ quantityReceived: "500.000000", unitCost: "0.0500" });
    const grn = buildGoodsReceipt({ status: GoodsReceiptStatus.Accepted, lines: [grnLine] });
    const po = buildPurchaseOrder();
    deps.repository.findGoodsReceiptByUuid.mockResolvedValue(grn);
    deps.repository.findPurchaseOrderById.mockResolvedValue(po);
    deps.repository.findPurchaseReturnByNumber.mockResolvedValue(null);
    deps.repository.listPurchaseReturnsByGoodsReceipt.mockResolvedValue([]);
    deps.repository.createPurchaseReturn.mockImplementation(async (_t, props, lines) =>
      buildPurchaseReturn({
        returnNumber: props.returnNumber,
        reason: props.reason,
        lines: lines.map((l, idx) =>
          buildPurchaseReturnLine({
            id: BigInt(61 + idx),
            quantityReturned: l.quantityReturned,
            unitCost: l.unitCost,
          }),
        ),
      }),
    );

    const ret = await createPurchaseReturn(
      {
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        goodsReceiptUuid: grn.uuid,
        returnNumber: "PRT-2027-001",
        returnDate: RETURN_DATE,
        reason: PurchaseReturnReason.Defect,
        lines: [{ goodsReceiptLineUuid: grnLine.uuid, quantityReturned: "50" }],
      },
      deps,
    );

    expect(ret.status).toBe(PurchaseReturnStatus.Initiated);
    expect(ret.lines[0]!.quantityReturned).toBe("50");
    expect(ret.lines[0]!.unitCost).toBe("0.0500");
  });

  it("rejects non-Accepted Goods Receipt and quantities exceeding remaining net of prior returns (PRT-001)", async () => {
    const deps = createPurchaseDeps([PURCHASE_RETURN_PERMISSIONS.create]);
    const grnLine = buildGoodsReceiptLine({ quantityReceived: "100.000000" });
    deps.repository.findGoodsReceiptByUuid.mockResolvedValue(
      buildGoodsReceipt({ status: GoodsReceiptStatus.Received, lines: [grnLine] }),
    );
    await expect(
      createPurchaseReturn(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          goodsReceiptUuid: "00000000-0000-0000-0000-000000002310",
          returnNumber: "PRT-2027-002",
          returnDate: RETURN_DATE,
          reason: PurchaseReturnReason.Defect,
          lines: [{ goodsReceiptLineUuid: grnLine.uuid, quantityReturned: "50" }],
        },
        deps,
      ),
    ).rejects.toBeInstanceOf(PurchaseReturnReceiptNotEligibleError);

    deps.repository.findGoodsReceiptByUuid.mockResolvedValue(
      buildGoodsReceipt({ status: GoodsReceiptStatus.Accepted, lines: [grnLine] }),
    );
    deps.repository.findPurchaseOrderById.mockResolvedValue(buildPurchaseOrder());
    deps.repository.findPurchaseReturnByNumber.mockResolvedValue(null);
    deps.repository.listPurchaseReturnsByGoodsReceipt.mockResolvedValue([
      buildPurchaseReturn({ lines: [buildPurchaseReturnLine({ goodsReceiptLineId: grnLine.id, quantityReturned: "60.000000" })] }),
    ]);

    await expect(
      createPurchaseReturn(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          goodsReceiptUuid: "00000000-0000-0000-0000-000000002310",
          returnNumber: "PRT-2027-003",
          returnDate: RETURN_DATE,
          reason: PurchaseReturnReason.OverShipment,
          lines: [{ goodsReceiptLineUuid: grnLine.uuid, quantityReturned: "41" }],
        },
        deps,
      ),
    ).rejects.toBeInstanceOf(PurchaseReturnQuantityExceedsRemainingError);
  });

  it("ships a Purchase Return via Inventory issueStock and records stockMovementUuid (PRT-002)", async () => {
    const deps = createPurchaseDeps([PURCHASE_RETURN_PERMISSIONS.ship]);
    const ret = buildPurchaseReturn({ status: PurchaseReturnStatus.Initiated });
    deps.repository.findPurchaseReturnByUuid.mockResolvedValue(ret);
    deps.repository.updatePurchaseReturn.mockImplementation(async (_t, _u, props) =>
      buildPurchaseReturn({ ...ret, status: props.status, shippedAt: props.shippedAt }),
    );

    const shipped = await shipPurchaseReturn(
      { tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, purchaseReturnUuid: ret.uuid },
      deps,
    );

    expect(shipped.status).toBe(PurchaseReturnStatus.Shipped);
    expect(deps.inventoryStockReservation.issueStock).toHaveBeenCalledWith(
      expect.objectContaining({
        referenceType: "PURCHASE_RETURN",
        referenceUuid: ret.uuid,
        quantity: "50.000000",
      }),
    );
    expect(deps.repository.setPurchaseReturnLineStockMovement).toHaveBeenCalledWith(
      TENANT_ID,
      ret.lines[0]!.uuid,
      "00000000-0000-0000-0000-000000002699",
      "fake-tx",
    );
  });

  it("fails ship if Inventory issueStock fails (PRT-002)", async () => {
    const deps = createPurchaseDeps([PURCHASE_RETURN_PERMISSIONS.ship]);
    deps.repository.findPurchaseReturnByUuid.mockResolvedValue(buildPurchaseReturn({ status: PurchaseReturnStatus.Initiated }));
    deps.inventoryStockReservation.issueStock.mockResolvedValue({ ok: false, reason: "INSUFFICIENT_STOCK", available: "10" });

    await expect(
      shipPurchaseReturn({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, purchaseReturnUuid: "00000000-0000-0000-0000-000000002610" }, deps),
    ).rejects.toBeInstanceOf(PurchaseReturnStockIssueFailedError);
  });

  it("completes a Shipped Purchase Return and generates a linked Draft Debit Note (Example 60.11 / 59.11, PRT-003)", async () => {
    const deps = createPurchaseDeps([PURCHASE_RETURN_PERMISSIONS.complete]);
    const ret = buildPurchaseReturn({ status: PurchaseReturnStatus.Shipped });
    const grn = buildGoodsReceipt({ status: GoodsReceiptStatus.Accepted, lines: [buildGoodsReceiptLine()] });
    const inv = buildPurchaseInvoice({
      status: PurchaseInvoiceStatus.Posted,
      totalAmount: "29.5000",
      paidAmount: "0.0000",
      debitedAmount: "0.0000",
      lines: [buildPurchaseInvoiceLine({ taxRate: "18.0000" })],
    });
    deps.repository.findPurchaseReturnByUuid.mockResolvedValue(ret);
    deps.repository.findPurchaseInvoiceById.mockResolvedValue(inv);
    deps.repository.findDebitNoteByNumber.mockResolvedValue(null);
    deps.repository.findGoodsReceiptById.mockResolvedValue(grn);
    deps.repository.createDebitNote.mockResolvedValue(buildDebitNote({ uuid: "00000000-0000-0000-0000-000000002599" }));
    deps.repository.updatePurchaseReturn.mockImplementation(async (_t, _u, props) =>
      buildPurchaseReturn({ ...ret, status: props.status, debitNoteUuid: props.debitNoteUuid, completedAt: props.completedAt }),
    );

    const completed = await completePurchaseReturn(
      { tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, purchaseReturnUuid: ret.uuid, debitNoteNumber: "DBN-2027-009" },
      deps,
    );

    expect(completed.status).toBe(PurchaseReturnStatus.Completed);
    expect(completed.debitNoteUuid).toBe("00000000-0000-0000-0000-000000002599");
    expect(deps.repository.createDebitNote).toHaveBeenCalledWith(
      TENANT_ID,
      expect.objectContaining({
        purchaseReturnUuid: ret.uuid,
        debitNoteNumber: "DBN-2027-009",
        reason: DebitNoteReason.PurchaseReturn,
        subtotalAmount: "2.5000",
        taxAmount: "0.4500",
        totalAmount: "2.9500",
      }),
      expect.any(Array),
      "fake-tx",
    );
  });

  it("rejects completing without an eligible Purchase Invoice, from Initiated status, or without permission", async () => {
    const deps = createPurchaseDeps([PURCHASE_RETURN_PERMISSIONS.complete]);
    deps.repository.findPurchaseReturnByUuid.mockResolvedValue(
      buildPurchaseReturn({ status: PurchaseReturnStatus.Shipped, purchaseInvoiceId: null }),
    );
    await expect(
      completePurchaseReturn(
        { tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, purchaseReturnUuid: "00000000-0000-0000-0000-000000002610", debitNoteNumber: "DBN-1" },
        deps,
      ),
    ).rejects.toBeInstanceOf(PurchaseReturnInvoiceRequiredError);

    deps.repository.findPurchaseReturnByUuid.mockResolvedValue(buildPurchaseReturn({ status: PurchaseReturnStatus.Initiated }));
    await expect(
      completePurchaseReturn(
        { tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, purchaseReturnUuid: "00000000-0000-0000-0000-000000002610", debitNoteNumber: "DBN-1" },
        deps,
      ),
    ).rejects.toBeInstanceOf(InvalidPurchaseReturnStatusTransitionError);

    const denied = createPurchaseDeps([]);
    await expect(
      completePurchaseReturn(
        { tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, purchaseReturnUuid: "00000000-0000-0000-0000-000000002610", debitNoteNumber: "DBN-1" },
        denied,
      ),
    ).rejects.toBeInstanceOf(PermissionDeniedError);
  });
});
