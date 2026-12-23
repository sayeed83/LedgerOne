import express, { NextFunction, Request, Response } from "express";
import request from "supertest";
import { createDeliveryRouter } from "../../../src/shared/sales";
import { DELIVERY_PERMISSIONS, DeliveryPermissionKey } from "../../../src/shared/sales/business/delivery-authorization";
import { SalesDependencies } from "../../../src/shared/sales/business/sales.composition";
import { DeliveryStatus } from "../../../src/shared/sales/domain/enums/delivery-status.enum";
import { SalesOrderStatus } from "../../../src/shared/sales/domain/enums/sales-order-status.enum";
import {
  ACTOR_USER_UUID,
  buildDelivery,
  buildDeliveryLine,
  buildSalesOrder,
  buildSalesOrderLine,
  createFakeAuthorizationPermissionCheckContract,
  createPriceListLineDeps,
} from "../../../src/shared/sales/business/test-support/fixtures";

const TENANT_ID = 1n;
const ORDER = buildSalesOrder({
  status: SalesOrderStatus.Confirmed,
  lines: [buildSalesOrderLine({ id: 70n, quantityOrdered: "100.000000", quantityDelivered: "0.000000" })],
});
const DELIVERY = buildDelivery({
  lines: [buildDeliveryLine({ salesOrderLineId: 70n, quantity: "60.000000" })],
});
const ALL_KEYS = Object.values(DELIVERY_PERMISSIONS) as DeliveryPermissionKey[];

function buildDeps(grantedKeys?: readonly string[]): SalesDependencies {
  const base = createPriceListLineDeps();
  (base.repository.findSalesOrderByUuid as jest.Mock).mockResolvedValue(ORDER);
  (base.repository.findSalesOrderById as jest.Mock).mockResolvedValue(ORDER);
  (base.repository.findDeliveryByNumber as jest.Mock).mockResolvedValue(null);
  (base.repository.createDelivery as jest.Mock).mockResolvedValue(DELIVERY);
  (base.repository.findDeliveryByUuid as jest.Mock).mockResolvedValue(DELIVERY);
  (base.repository.listDeliveriesByCompany as jest.Mock).mockResolvedValue([DELIVERY]);
  (base.repository.updateDelivery as jest.Mock).mockImplementation(async (_t, _u, props) =>
    buildDelivery({ ...(props.status ? { status: props.status } : {}) }),
  );
  return {
    ...base,
    authorizationPermissionCheck: createFakeAuthorizationPermissionCheckContract(grantedKeys),
  };
}

function buildApp(deps: SalesDependencies) {
  const app = express();
  app.use(express.json());
  app.use((req: Request, _res: Response, next: NextFunction) => {
    req.user = { userUuid: ACTOR_USER_UUID, tenantId: TENANT_ID, tokenId: "tok-1" };
    req.tenantId = TENANT_ID;
    next();
  });
  app.use("/api/v1/deliveries", createDeliveryRouter(deps));
  return app;
}

function expectNoHiddenFields(data: Record<string, unknown>) {
  expect(data.id).toBeUndefined();
  expect(data.tenantId).toBeUndefined();
  expect(data.salesOrderId).toBeUndefined();
  expect(data.createdBy).toBeUndefined();
  expect(data.updatedBy).toBeUndefined();
  expect(data.deletedAt).toBeUndefined();
}

describe("Delivery routes (Ch.49, ADR-012)", () => {
  it("POST /api/v1/deliveries prepares a Delivery (201) and hides internal IDs", async () => {
    const deps = buildDeps([DELIVERY_PERMISSIONS.create]);
    const res = await request(buildApp(deps))
      .post("/api/v1/deliveries")
      .send({
        salesOrderUuid: ORDER.uuid,
        deliveryNumber: "DLV-2027-001",
        deliveryDate: "2027-02-20",
        lines: [{ salesOrderLineUuid: ORDER.lines[0]!.uuid, quantity: "60" }],
      });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe(DeliveryStatus.Prepared);
    expectNoHiddenFields(res.body.data);
  });

  it("fast-fails with 403 AUTHZ_PERMISSION_DENIED when permission is missing", async () => {
    const deps = buildDeps([]);
    const res = await request(buildApp(deps)).get("/api/v1/deliveries").query({ companyUuid: ORDER.companyUuid });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("AUTHZ_PERMISSION_DENIED");
    expect(deps.repository.listDeliveriesByCompany).not.toHaveBeenCalled();
  });

  it("dispatches and marks delivered, issuing Stock and mapping DLV-001 errors", async () => {
    const deps = buildDeps(ALL_KEYS);
    const app = buildApp(deps);

    const exceed = await request(app)
      .post("/api/v1/deliveries")
      .send({
        salesOrderUuid: ORDER.uuid,
        deliveryNumber: "DLV-2027-002",
        deliveryDate: "2027-02-20",
        lines: [{ salesOrderLineUuid: ORDER.lines[0]!.uuid, quantity: "999" }],
      });
    expect(exceed.status).toBe(422);
    expect(exceed.body.error.code).toBe("SLS_DELIVERY_QUANTITY_EXCEEDS_REMAINING");

    const dispatched = await request(app).post(`/api/v1/deliveries/${DELIVERY.uuid}/dispatch`);
    expect(dispatched.status).toBe(200);
    expect(dispatched.body.data.status).toBe(DeliveryStatus.Dispatched);
    expect(deps.inventoryStockReservation.issueReservedStock).toHaveBeenCalled();

    (deps.repository.findDeliveryByUuid as jest.Mock).mockResolvedValue(buildDelivery({ status: DeliveryStatus.Dispatched }));
    const delivered = await request(app).post(`/api/v1/deliveries/${DELIVERY.uuid}/deliver`);
    expect(delivered.status).toBe(200);
    expect(delivered.body.data.status).toBe(DeliveryStatus.Delivered);
  });
});
