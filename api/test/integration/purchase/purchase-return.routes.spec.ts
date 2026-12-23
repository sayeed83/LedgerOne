import express, { NextFunction, Request, Response } from "express";
import request from "supertest";
import { createPurchaseReturnRouter } from "../../../src/shared/purchase";
import { PURCHASE_RETURN_PERMISSIONS, PurchaseReturnPermissionKey } from "../../../src/shared/purchase/business/purchase-return-authorization";
import { PurchaseDependencies } from "../../../src/shared/purchase/business/purchase.composition";
import { GoodsReceiptStatus } from "../../../src/shared/purchase/domain/enums/goods-receipt-status.enum";
import { PurchaseInvoiceStatus } from "../../../src/shared/purchase/domain/enums/purchase-invoice-status.enum";
import { PurchaseReturnReason } from "../../../src/shared/purchase/domain/enums/purchase-return-reason.enum";
import { PurchaseReturnStatus } from "../../../src/shared/purchase/domain/enums/purchase-return-status.enum";
import {
  ACTOR_USER_UUID,
  buildDebitNote,
  buildGoodsReceipt,
  buildGoodsReceiptLine,
  buildPurchaseInvoice,
  buildPurchaseInvoiceLine,
  buildPurchaseOrder,
  buildPurchaseReturn,
  createPurchaseDeps,
} from "../../../src/shared/purchase/business/test-support/fixtures";

const TENANT_ID = 1n;
const ALL_KEYS = Object.values(PURCHASE_RETURN_PERMISSIONS) as PurchaseReturnPermissionKey[];
const GRN_LINE = buildGoodsReceiptLine();
const GRN = buildGoodsReceipt({ status: GoodsReceiptStatus.Accepted, lines: [GRN_LINE] });
const PO = buildPurchaseOrder();
const INV = buildPurchaseInvoice({ status: PurchaseInvoiceStatus.Posted, lines: [buildPurchaseInvoiceLine()] });
const RET = buildPurchaseReturn();

function buildApp(deps: PurchaseDependencies) {
  const app = express();
  app.use(express.json());
  app.use((req: Request, _res: Response, next: NextFunction) => {
    req.user = { userUuid: ACTOR_USER_UUID, tenantId: TENANT_ID, tokenId: "tok-1" };
    req.tenantId = TENANT_ID;
    next();
  });
  app.use("/api/v1/purchase-returns", createPurchaseReturnRouter(deps));
  return app;
}

describe("Purchase Return routes (Ch.60, ADR-023)", () => {
  it("POST /api/v1/purchase-returns initiates a Purchase Return (201) without internal IDs (PK-003)", async () => {
    const deps = createPurchaseDeps([PURCHASE_RETURN_PERMISSIONS.create]);
    deps.repository.findGoodsReceiptByUuid.mockResolvedValue(GRN);
    deps.repository.findPurchaseOrderById.mockResolvedValue(PO);
    deps.repository.findPurchaseReturnByNumber.mockResolvedValue(null);
    deps.repository.listPurchaseReturnsByGoodsReceipt.mockResolvedValue([]);
    deps.repository.createPurchaseReturn.mockResolvedValue(RET);

    const res = await request(buildApp(deps))
      .post("/api/v1/purchase-returns")
      .send({
        goodsReceiptUuid: GRN.uuid,
        returnNumber: "PRT-2027-001",
        returnDate: "2027-03-09",
        reason: PurchaseReturnReason.Defect,
        lines: [{ goodsReceiptLineUuid: GRN_LINE.uuid, quantityReturned: "50" }],
      });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe(PurchaseReturnStatus.Initiated);
    expect(res.body.data.id).toBeUndefined();
    expect(res.body.data.vendorId).toBeUndefined();
    expect(res.body.data.goodsReceiptId).toBeUndefined();
  });

  it("POST .../ship and .../complete issue Stock and generate linked Debit Note", async () => {
    const deps = createPurchaseDeps(ALL_KEYS);
    deps.repository.findPurchaseReturnByUuid.mockResolvedValue(RET);
    deps.repository.updatePurchaseReturn.mockImplementation(async (_t, _u, props) =>
      buildPurchaseReturn({ ...RET, status: props.status, shippedAt: props.shippedAt, debitNoteUuid: props.debitNoteUuid, completedAt: props.completedAt }),
    );

    const shipped = await request(buildApp(deps)).post(`/api/v1/purchase-returns/${RET.uuid}/ship`);
    expect(shipped.status).toBe(200);
    expect(shipped.body.data.status).toBe(PurchaseReturnStatus.Shipped);
    expect(deps.inventoryStockReservation.issueStock).toHaveBeenCalled();

    deps.repository.findPurchaseReturnByUuid.mockResolvedValue(buildPurchaseReturn({ status: PurchaseReturnStatus.Shipped }));
    deps.repository.findPurchaseInvoiceById.mockResolvedValue(INV);
    deps.repository.findDebitNoteByNumber.mockResolvedValue(null);
    deps.repository.findGoodsReceiptById.mockResolvedValue(GRN);
    deps.repository.createDebitNote.mockResolvedValue(buildDebitNote({ uuid: "00000000-0000-0000-0000-000000002599" }));

    const completed = await request(buildApp(deps))
      .post(`/api/v1/purchase-returns/${RET.uuid}/complete`)
      .send({ debitNoteNumber: "DBN-2027-009" });
    expect(completed.status).toBe(200);
    expect(completed.body.data.status).toBe(PurchaseReturnStatus.Completed);
    expect(completed.body.data.debitNoteUuid).toBe("00000000-0000-0000-0000-000000002599");
  });

  it("fast-fails with 403 AUTHZ_PERMISSION_DENIED when permission is missing", async () => {
    const deps = createPurchaseDeps([]);
    const res = await request(buildApp(deps)).get("/api/v1/purchase-returns").query({ companyUuid: GRN.companyUuid });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("AUTHZ_PERMISSION_DENIED");
    expect(deps.repository.listPurchaseReturnsByCompany).not.toHaveBeenCalled();
  });
});
