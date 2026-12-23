import express, { NextFunction, Request, Response } from "express";
import request from "supertest";
import { createPurchaseInvoiceRouter } from "../../../src/shared/purchase";
import { PURCHASE_INVOICE_PERMISSIONS, PurchaseInvoicePermissionKey } from "../../../src/shared/purchase/business/purchase-invoice-authorization";
import { PurchaseDependencies } from "../../../src/shared/purchase/business/purchase.composition";
import { GoodsReceiptStatus } from "../../../src/shared/purchase/domain/enums/goods-receipt-status.enum";
import { PurchaseInvoiceStatus } from "../../../src/shared/purchase/domain/enums/purchase-invoice-status.enum";
import { PurchaseOrderStatus } from "../../../src/shared/purchase/domain/enums/purchase-order-status.enum";
import {
  ACTOR_USER_UUID,
  buildGoodsReceipt,
  buildGoodsReceiptLine,
  buildPurchaseInvoice,
  buildPurchaseOrder,
  buildPurchaseOrderLine,
  buildVendor,
  createPurchaseDeps,
} from "../../../src/shared/purchase/business/test-support/fixtures";

const TENANT_ID = 1n;
const ALL_KEYS = Object.values(PURCHASE_INVOICE_PERMISSIONS) as PurchaseInvoicePermissionKey[];
const PO_LINE = buildPurchaseOrderLine({ id: 21n, quantityOrdered: "500.000000", unitPrice: "0.0500" });
const PO = buildPurchaseOrder({ status: PurchaseOrderStatus.Received, lines: [PO_LINE] });
const GRN = buildGoodsReceipt({
  status: GoodsReceiptStatus.Accepted,
  lines: [buildGoodsReceiptLine({ purchaseOrderLineId: 21n, quantityAccepted: "500.000000", unitCost: "0.0500" })],
});
const INV = buildPurchaseInvoice();

function buildApp(deps: PurchaseDependencies) {
  const app = express();
  app.use(express.json());
  app.use((req: Request, _res: Response, next: NextFunction) => {
    req.user = { userUuid: ACTOR_USER_UUID, tenantId: TENANT_ID, tokenId: "tok-1" };
    req.tenantId = TENANT_ID;
    next();
  });
  app.use("/api/v1/purchase-invoices", createPurchaseInvoiceRouter(deps));
  return app;
}

describe("Purchase Invoice routes (Ch.58, ADR-021)", () => {
  it("POST /api/v1/purchase-invoices creates a Draft bill (201) without internal IDs", async () => {
    const deps = createPurchaseDeps([PURCHASE_INVOICE_PERMISSIONS.create]);
    deps.repository.findPurchaseOrderByUuid.mockResolvedValue(PO);
    deps.repository.findGoodsReceiptByUuid.mockResolvedValue(GRN);
    deps.repository.findPurchaseInvoiceByNumber.mockResolvedValue(null);
    deps.repository.findVendorById.mockResolvedValue(buildVendor({ paymentTerms: "Net-45" }));
    deps.repository.createPurchaseInvoice.mockResolvedValue(INV);

    const res = await request(buildApp(deps))
      .post("/api/v1/purchase-invoices")
      .send({
        purchaseOrderUuid: PO.uuid,
        goodsReceiptUuid: GRN.uuid,
        invoiceNumber: "PINV-2027-001",
        postingDate: "2027-03-06",
        lines: [{ purchaseOrderLineUuid: PO_LINE.uuid, quantity: "500", unitPrice: "0.05", taxRate: "18" }],
      });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe(PurchaseInvoiceStatus.Draft);
    expect(res.body.data.id).toBeUndefined();
    expect(res.body.data.vendorId).toBeUndefined();
  });

  it("POST .../match and .../post execute three-way match and AP Journal Entry posting", async () => {
    const deps = createPurchaseDeps(ALL_KEYS);
    deps.repository.findPurchaseInvoiceByUuid.mockResolvedValue(INV);
    deps.repository.findPurchaseOrderById.mockResolvedValue(PO);
    deps.repository.findGoodsReceiptById.mockResolvedValue(GRN);
    deps.repository.updatePurchaseInvoice.mockImplementation(async (_t, _u, props) =>
      buildPurchaseInvoice({ ...INV, status: props.status, journalEntryUuid: props.journalEntryUuid }),
    );

    const matched = await request(buildApp(deps)).post(`/api/v1/purchase-invoices/${INV.uuid}/match`);
    expect(matched.status).toBe(200);
    expect(matched.body.data.status).toBe(PurchaseInvoiceStatus.Matched);

    deps.repository.findPurchaseInvoiceByUuid.mockResolvedValue(buildPurchaseInvoice({ status: PurchaseInvoiceStatus.Matched }));
    const posted = await request(buildApp(deps))
      .post(`/api/v1/purchase-invoices/${INV.uuid}/post`)
      .send({
        inventoryOrExpenseAccountUuid: "00000000-0000-0000-0000-00000000aa01",
        payableAccountUuid: "00000000-0000-0000-0000-00000000aa02",
        taxInputAccountUuid: "00000000-0000-0000-0000-00000000aa03",
      });
    expect(posted.status).toBe(200);
    expect(posted.body.data.status).toBe(PurchaseInvoiceStatus.Posted);
    expect(deps.accountingJournalPosting.createAndPostJournalEntry).toHaveBeenCalled();
  });

  it("fast-fails with 403 AUTHZ_PERMISSION_DENIED when permission is missing", async () => {
    const deps = createPurchaseDeps([]);
    const res = await request(buildApp(deps)).get("/api/v1/purchase-invoices").query({ companyUuid: PO.companyUuid });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("AUTHZ_PERMISSION_DENIED");
    expect(deps.repository.listPurchaseInvoicesByCompany).not.toHaveBeenCalled();
  });
});
