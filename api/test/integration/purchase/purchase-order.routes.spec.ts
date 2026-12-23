import express, { NextFunction, Request, Response } from "express";
import request from "supertest";
import { createPurchaseOrderRouter } from "../../../src/shared/purchase";
import { PURCHASE_ORDER_PERMISSIONS, PurchaseOrderPermissionKey } from "../../../src/shared/purchase/business/purchase-order-authorization";
import { PurchaseDependencies } from "../../../src/shared/purchase/business/purchase.composition";
import { PurchaseOrderStatus } from "../../../src/shared/purchase/domain/enums/purchase-order-status.enum";
import { PurchaseRequestStatus } from "../../../src/shared/purchase/domain/enums/purchase-request-status.enum";
import { VendorStatus } from "../../../src/shared/purchase/domain/enums/vendor-status.enum";
import {
  ACTOR_USER_UUID,
  APPROVER_USER_UUID,
  buildPurchaseOrder,
  buildPurchaseRequest,
  buildVendor,
  createPurchaseDeps,
} from "../../../src/shared/purchase/business/test-support/fixtures";

const TENANT_ID = 1n;
const ALL_KEYS = Object.values(PURCHASE_ORDER_PERMISSIONS) as PurchaseOrderPermissionKey[];
const PO = buildPurchaseOrder();
const PR = buildPurchaseRequest({ status: PurchaseRequestStatus.Approved });
const VENDOR = buildVendor({ status: VendorStatus.Active });

function buildApp(deps: PurchaseDependencies, userUuid: string = ACTOR_USER_UUID) {
  const app = express();
  app.use(express.json());
  app.use((req: Request, _res: Response, next: NextFunction) => {
    req.user = { userUuid, tenantId: TENANT_ID, tokenId: "tok-1" };
    req.tenantId = TENANT_ID;
    next();
  });
  app.use("/api/v1/purchase-orders", createPurchaseOrderRouter(deps));
  return app;
}

describe("Purchase Order routes (Ch.56, ADR-019)", () => {
  it("POST /api/v1/purchase-orders/from-request converts Approved PR (201) without internal IDs", async () => {
    const deps = createPurchaseDeps([PURCHASE_ORDER_PERMISSIONS.create]);
    deps.repository.findPurchaseRequestByUuid.mockResolvedValue(PR);
    deps.repository.findVendorByUuid.mockResolvedValue(VENDOR);
    deps.repository.findPurchaseOrderByNumber.mockResolvedValue(null);
    deps.repository.createPurchaseOrder.mockResolvedValue(PO);

    const res = await request(buildApp(deps))
      .post("/api/v1/purchase-orders/from-request")
      .send({
        purchaseRequestUuid: PR.uuid,
        vendorUuid: VENDOR.uuid,
        warehouseUuid: "00000000-0000-0000-0000-000000000600",
        orderNumber: "PO-2027-001",
        currencyUuid: PO.currencyUuid,
        orderDate: "2027-03-02",
        expectedDeliveryDate: "2027-03-20",
      });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe(PurchaseOrderStatus.Draft);
    expect(res.body.data.id).toBeUndefined();
    expect(res.body.data.vendorId).toBeUndefined();
  });

  it("POST /api/v1/purchase-orders/:uuid/confirm blocks PR requester self-approval (403)", async () => {
    const deps = createPurchaseDeps(ALL_KEYS);
    deps.repository.findPurchaseOrderByUuid.mockResolvedValue(buildPurchaseOrder({ purchaseRequestId: PR.id }));
    deps.repository.findPurchaseRequestById.mockResolvedValue(PR);

    const denied = await request(buildApp(deps, ACTOR_USER_UUID)).post(`/api/v1/purchase-orders/${PO.uuid}/confirm`);
    expect(denied.status).toBe(403);
    expect(denied.body.error.code).toBe("PRC_PURCHASE_ORDER_SELF_APPROVAL");

    deps.repository.updatePurchaseOrder.mockImplementation(async (_t, _u, props) =>
      buildPurchaseOrder({ ...PO, status: props.status, confirmedByUserUuid: props.confirmedByUserUuid }),
    );
    const confirmed = await request(buildApp(deps, APPROVER_USER_UUID)).post(`/api/v1/purchase-orders/${PO.uuid}/confirm`);
    expect(confirmed.status).toBe(200);
    expect(confirmed.body.data.status).toBe(PurchaseOrderStatus.Confirmed);
  });

  it("fast-fails with 403 AUTHZ_PERMISSION_DENIED when permission is missing", async () => {
    const deps = createPurchaseDeps([]);
    const res = await request(buildApp(deps)).get("/api/v1/purchase-orders").query({ companyUuid: PO.companyUuid });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("AUTHZ_PERMISSION_DENIED");
    expect(deps.repository.listPurchaseOrdersByCompany).not.toHaveBeenCalled();
  });
});
