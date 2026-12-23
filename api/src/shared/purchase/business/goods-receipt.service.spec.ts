import {
  acceptGoodsReceipt,
  createGoodsReceipt,
  getGoodsReceipt,
  inspectGoodsReceipt,
  listGoodsReceiptsByCompany,
} from "./goods-receipt.service";
import { GoodsReceiptStatus } from "../domain/enums/goods-receipt-status.enum";
import { PurchaseOrderStatus } from "../domain/enums/purchase-order-status.enum";
import {
  GoodsReceiptAlreadyExistsError,
  GoodsReceiptInspectionMismatchError,
  GoodsReceiptNotFoundError,
  GoodsReceiptOrderNotEligibleError,
  GoodsReceiptQuantityExceedsRemainingError,
  GoodsReceiptStockReceiptFailedError,
  PermissionDeniedError,
} from "../domain/errors/purchase.errors";
import {
  ACTOR_USER_UUID,
  buildGoodsReceipt,
  buildGoodsReceiptLine,
  buildPurchaseOrder,
  buildPurchaseOrderLine,
  createPurchaseDeps,
} from "./test-support/fixtures";

const TENANT_ID = 1n;
const day = (iso: string) => new Date(`${iso}T00:00:00.000Z`);

describe("Goods Receipt service (Ch.57, GRC-001–GRC-004, ADR-020)", () => {
  it("creates a Goods Receipt against a Confirmed PO and enforces GRC-001/GRC-004", async () => {
    const deps = createPurchaseDeps();
    const poLine = buildPurchaseOrderLine({ quantityOrdered: "500.000000", quantityReceived: "0.000000" });
    const po = buildPurchaseOrder({ status: PurchaseOrderStatus.Confirmed, lines: [poLine] });
    deps.repository.findPurchaseOrderByUuid.mockResolvedValue(po);
    deps.repository.findGoodsReceiptByNumber.mockResolvedValue(null);
    deps.repository.createGoodsReceipt.mockResolvedValue(buildGoodsReceipt());

    const created = await createGoodsReceipt(
      {
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        purchaseOrderUuid: po.uuid,
        receiptNumber: "GRN-2027-001",
        receiptDate: day("2027-03-05"),
        lines: [{ purchaseOrderLineUuid: poLine.uuid, quantityReceived: "500" }],
      },
      deps,
    );
    expect(created.status).toBe(GoodsReceiptStatus.Received);

    await expect(
      createGoodsReceipt(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          purchaseOrderUuid: po.uuid,
          receiptNumber: "GRN-OVER",
          receiptDate: day("2027-03-05"),
          lines: [{ purchaseOrderLineUuid: poLine.uuid, quantityReceived: "501" }],
        },
        deps,
      ),
    ).rejects.toThrow(GoodsReceiptQuantityExceedsRemainingError);

    deps.repository.findGoodsReceiptByNumber.mockResolvedValue(buildGoodsReceipt());
    await expect(
      createGoodsReceipt(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          purchaseOrderUuid: po.uuid,
          receiptNumber: "GRN-2027-001",
          receiptDate: day("2027-03-05"),
          lines: [{ purchaseOrderLineUuid: poLine.uuid, quantityReceived: "10" }],
        },
        deps,
      ),
    ).rejects.toThrow(GoodsReceiptAlreadyExistsError);

    deps.repository.findPurchaseOrderByUuid.mockResolvedValue(buildPurchaseOrder({ status: PurchaseOrderStatus.Draft }));
    await expect(
      createGoodsReceipt(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          purchaseOrderUuid: po.uuid,
          receiptNumber: "GRN-DRAFT",
          receiptDate: day("2027-03-05"),
          lines: [{ purchaseOrderLineUuid: poLine.uuid, quantityReceived: "10" }],
        },
        deps,
      ),
    ).rejects.toThrow(GoodsReceiptOrderNotEligibleError);
  });

  it("enforces accepted + rejected = received at inspection (GRC-003)", async () => {
    const deps = createPurchaseDeps();
    const line = buildGoodsReceiptLine({ quantityReceived: "500.000000" });
    const grn = buildGoodsReceipt({ status: GoodsReceiptStatus.Received, lines: [line] });
    deps.repository.findGoodsReceiptByUuid.mockResolvedValue(grn);
    deps.repository.updateGoodsReceipt.mockImplementation(async (_t, _u, props) => buildGoodsReceipt({ status: props.status }));

    await expect(
      inspectGoodsReceipt(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          goodsReceiptUuid: grn.uuid,
          lines: [{ goodsReceiptLineUuid: line.uuid, quantityAccepted: "400", quantityRejected: "50" }],
        },
        deps,
      ),
    ).rejects.toThrow(GoodsReceiptInspectionMismatchError);

    const inspected = await inspectGoodsReceipt(
      {
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        goodsReceiptUuid: grn.uuid,
        lines: [{ goodsReceiptLineUuid: line.uuid, quantityAccepted: "450", quantityRejected: "50", inspectionNotes: "50 rusted" }],
      },
      deps,
    );
    expect(inspected.status).toBe(GoodsReceiptStatus.Inspected);
  });

  it("accepts inspected receipt: restocks accepted qty only via GOODS_RECEIPT movement and sets PO PARTIALLY_RECEIVED (GRC-002)", async () => {
    const deps = createPurchaseDeps();
    const poLine = buildPurchaseOrderLine({ id: 21n, quantityOrdered: "500.000000", quantityReceived: "0.000000" });
    const po = buildPurchaseOrder({ status: PurchaseOrderStatus.Confirmed, lines: [poLine] });
    const line = buildGoodsReceiptLine({
      purchaseOrderLineId: 21n,
      quantityReceived: "500.000000",
      quantityAccepted: "450.000000",
      quantityRejected: "50.000000",
    });
    const grn = buildGoodsReceipt({ status: GoodsReceiptStatus.Inspected, lines: [line] });

    deps.repository.findGoodsReceiptByUuid.mockResolvedValue(grn);
    deps.repository.findPurchaseOrderById.mockResolvedValue(po);
    deps.repository.updateGoodsReceipt.mockImplementation(async (_t, _u, props) => buildGoodsReceipt({ status: props.status }));

    const accepted = await acceptGoodsReceipt({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, goodsReceiptUuid: grn.uuid }, deps);
    expect(accepted.status).toBe(GoodsReceiptStatus.Accepted);
    expect(deps.inventoryStockReservation.receiveStock).toHaveBeenCalledWith(
      expect.objectContaining({ referenceType: "GOODS_RECEIPT", quantity: "450", referenceUuid: grn.uuid }),
    );
    expect(deps.repository.updatePurchaseOrderLineReceived).toHaveBeenCalledWith(TENANT_ID, 21n, "450", "fake-tx");
    expect(deps.repository.updatePurchaseOrder).toHaveBeenCalledWith(
      TENANT_ID,
      po.uuid,
      expect.objectContaining({ status: PurchaseOrderStatus.PartiallyReceived }),
      undefined,
      "fake-tx",
    );
  });

  it("direct-accepts RECEIVED goods (full receipt -> PO RECEIVED) and rejects all-failed inspection without restocking", async () => {
    const deps = createPurchaseDeps();
    const poLine = buildPurchaseOrderLine({ id: 21n, quantityOrdered: "500.000000", quantityReceived: "0.000000" });
    const po = buildPurchaseOrder({ status: PurchaseOrderStatus.Confirmed, lines: [poLine] });
    const fullGrn = buildGoodsReceipt({ status: GoodsReceiptStatus.Received, lines: [buildGoodsReceiptLine({ quantityReceived: "500.000000" })] });
    deps.repository.findGoodsReceiptByUuid.mockResolvedValue(fullGrn);
    deps.repository.findPurchaseOrderById.mockResolvedValue(po);
    deps.repository.updateGoodsReceipt.mockImplementation(async (_t, _u, props) => buildGoodsReceipt({ status: props.status }));

    await acceptGoodsReceipt({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, goodsReceiptUuid: fullGrn.uuid }, deps);
    expect(deps.repository.updatePurchaseOrder).toHaveBeenCalledWith(
      TENANT_ID,
      po.uuid,
      expect.objectContaining({ status: PurchaseOrderStatus.Received }),
      undefined,
      "fake-tx",
    );

    const rejectedGrn = buildGoodsReceipt({
      status: GoodsReceiptStatus.Inspected,
      lines: [buildGoodsReceiptLine({ quantityReceived: "50.000000", quantityAccepted: "0.000000", quantityRejected: "50.000000" })],
    });
    deps.repository.findGoodsReceiptByUuid.mockResolvedValue(rejectedGrn);
    (deps.inventoryStockReservation.receiveStock as jest.Mock).mockClear();
    const rejected = await acceptGoodsReceipt({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, goodsReceiptUuid: rejectedGrn.uuid }, deps);
    expect(rejected.status).toBe(GoodsReceiptStatus.Rejected);
    expect(deps.inventoryStockReservation.receiveStock).not.toHaveBeenCalled();
  });

  it("handles Inventory failure, missing receipt, and AUTHZ-003 denials", async () => {
    const deps = createPurchaseDeps();
    deps.repository.findGoodsReceiptByUuid.mockResolvedValue(buildGoodsReceipt({ status: GoodsReceiptStatus.Received }));
    deps.repository.findPurchaseOrderById.mockResolvedValue(buildPurchaseOrder({ status: PurchaseOrderStatus.Confirmed }));
    deps.inventoryStockReservation.receiveStock.mockResolvedValue({ ok: false, reason: "STOCK_NOT_FOUND" });

    await expect(
      acceptGoodsReceipt({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, goodsReceiptUuid: buildGoodsReceipt().uuid }, deps),
    ).rejects.toThrow(GoodsReceiptStockReceiptFailedError);

    deps.repository.findGoodsReceiptByUuid.mockResolvedValue(null);
    await expect(getGoodsReceipt({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, goodsReceiptUuid: "missing" }, deps)).rejects.toThrow(
      GoodsReceiptNotFoundError,
    );

    const noPerm = createPurchaseDeps([]);
    await expect(
      listGoodsReceiptsByCompany({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, companyUuid: buildGoodsReceipt().companyUuid }, noPerm),
    ).rejects.toThrow(PermissionDeniedError);
  });
});
