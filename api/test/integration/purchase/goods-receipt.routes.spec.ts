import express, { NextFunction, Request, Response } from "express";
import request from "supertest";
import { createGoodsReceiptRouter } from "../../../src/shared/purchase";
import { GOODS_RECEIPT_PERMISSIONS, GoodsReceiptPermissionKey } from "../../../src/shared/purchase/business/goods-receipt-authorization";
import { PurchaseDependencies } from "../../../src/shared/purchase/business/purchase.composition";
import { GoodsReceiptStatus } from "../../../src/shared/purchase/domain/enums/goods-receipt-status.enum";
import { PurchaseOrderStatus } from "../../../src/shared/purchase/domain/enums/purchase-order-status.enum";
import {
  ACTOR_USER_UUID,
  buildGoodsReceipt,
  buildPurchaseOrder,
  buildPurchaseOrderLine,
  createPurchaseDeps,
} from "../../../src/shared/purchase/business/test-support/fixtures";

const TENANT_ID = 1n;
const ALL_KEYS = Object.values(GOODS_RECEIPT_PERMISSIONS) as GoodsReceiptPermissionKey[];
const PO_LINE = buildPurchaseOrderLine({ quantityOrdered: "500.000000", quantityReceived: "0.000000" });
const PO = buildPurchaseOrder({ status: PurchaseOrderStatus.Confirmed, lines: [PO_LINE] });
const GRN = buildGoodsReceipt();

function buildApp(deps: PurchaseDependencies) {
  const app = express();
  app.use(express.json());
  app.use((req: Request, _res: Response, next: NextFunction) => {
    req.user = { userUuid: ACTOR_USER_UUID, tenantId: TENANT_ID, tokenId: "tok-1" };
    req.tenantId = TENANT_ID;
    next();
  });
  app.use("/api/v1/goods-receipts", createGoodsReceiptRouter(deps));
  return app;
}

describe("Goods Receipt routes (Ch.57, ADR-020)", () => {
  it("POST /api/v1/goods-receipts creates a RECEIVED receipt (201) without internal IDs", async () => {
    const deps = createPurchaseDeps([GOODS_RECEIPT_PERMISSIONS.create]);
    deps.repository.findPurchaseOrderByUuid.mockResolvedValue(PO);
    deps.repository.findGoodsReceiptByNumber.mockResolvedValue(null);
    deps.repository.createGoodsReceipt.mockResolvedValue(GRN);

    const res = await request(buildApp(deps))
      .post("/api/v1/goods-receipts")
      .send({
        purchaseOrderUuid: PO.uuid,
        receiptNumber: "GRN-2027-001",
        receiptDate: "2027-03-05",
        lines: [{ purchaseOrderLineUuid: PO_LINE.uuid, quantityReceived: "500" }],
      });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe(GoodsReceiptStatus.Received);
    expect(res.body.data.id).toBeUndefined();
    expect(res.body.data.purchaseOrderId).toBeUndefined();
  });

  it("POST /api/v1/goods-receipts/:uuid/accept posts Stock Receipt and accepts GRN", async () => {
    const deps = createPurchaseDeps(ALL_KEYS);
    deps.repository.findGoodsReceiptByUuid.mockResolvedValue(GRN);
    deps.repository.findPurchaseOrderById.mockResolvedValue(PO);
    deps.repository.updateGoodsReceipt.mockImplementation(async (_t, _u, props) => buildGoodsReceipt({ status: props.status }));

    const res = await request(buildApp(deps)).post(`/api/v1/goods-receipts/${GRN.uuid}/accept`);
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe(GoodsReceiptStatus.Accepted);
    expect(deps.inventoryStockReservation.receiveStock).toHaveBeenCalled();
  });

  it("fast-fails with 403 AUTHZ_PERMISSION_DENIED when permission is missing", async () => {
    const deps = createPurchaseDeps([]);
    const res = await request(buildApp(deps)).get("/api/v1/goods-receipts").query({ companyUuid: PO.companyUuid });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("AUTHZ_PERMISSION_DENIED");
    expect(deps.repository.listGoodsReceiptsByCompany).not.toHaveBeenCalled();
  });
});
