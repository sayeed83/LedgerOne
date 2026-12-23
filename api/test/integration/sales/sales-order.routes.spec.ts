import express, { NextFunction, Request, Response } from "express";
import request from "supertest";
import { createSalesOrderRouter } from "../../../src/shared/sales";
import { SALES_ORDER_PERMISSIONS, SalesOrderPermissionKey } from "../../../src/shared/sales/business/sales-order-authorization";
import { SalesDependencies } from "../../../src/shared/sales/business/sales.composition";
import { QuotationStatus } from "../../../src/shared/sales/domain/enums/quotation-status.enum";
import { SalesOrderStatus } from "../../../src/shared/sales/domain/enums/sales-order-status.enum";
import {
  ACTOR_USER_UUID,
  buildCustomer,
  buildPriceList,
  buildPriceListLine,
  buildQuotation,
  buildSalesOrder,
  createFakeAuthorizationPermissionCheckContract,
  createPriceListLineDeps,
} from "../../../src/shared/sales/business/test-support/fixtures";

const TENANT_ID = 1n;
const COMPANY_UUID = buildPriceList().companyUuid;
const CURRENCY_UUID = buildPriceList().currencyUuid;
const CUSTOMER_UUID = buildCustomer().uuid;
const PRODUCT_UUID = buildPriceListLine().productUuid;
const WAREHOUSE_UUID = "00000000-0000-0000-0000-000000000600";
const ORDER_UUID = buildSalesOrder().uuid;
const ALL_KEYS = Object.values(SALES_ORDER_PERMISSIONS) as SalesOrderPermissionKey[];

function buildDeps(grantedKeys?: readonly string[]): SalesDependencies {
  const base = createPriceListLineDeps();
  (base.repository.findCustomerByUuid as jest.Mock).mockResolvedValue(buildCustomer({ id: 1n, creditLimit: "50000.0000" }));
  (base.repository.listCustomersByCompany as jest.Mock).mockResolvedValue([buildCustomer({ id: 1n, creditLimit: "50000.0000" })]);
  (base.repository.findSalesOrderByNumber as jest.Mock).mockResolvedValue(null);
  (base.repository.findSalesOrderByQuotationId as jest.Mock).mockResolvedValue(null);
  (base.repository.createSalesOrder as jest.Mock).mockResolvedValue(buildSalesOrder());
  (base.repository.updateSalesOrder as jest.Mock).mockImplementation(async (_t, _u, props) =>
    buildSalesOrder({ ...(props.status ? { status: props.status } : {}) }),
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
  app.use("/api/v1/sales-orders", createSalesOrderRouter(deps));
  return app;
}

function expectNoHiddenFields(data: Record<string, unknown>) {
  expect(data.id).toBeUndefined();
  expect(data.tenantId).toBeUndefined();
  expect(data.customerId).toBeUndefined();
  expect(data.quotationId).toBeUndefined();
  expect(data.createdBy).toBeUndefined();
  expect(data.updatedBy).toBeUndefined();
  expect(data.deletedAt).toBeUndefined();
}

describe("Sales Order routes (Ch.48, ADR-011)", () => {
  it("POST /api/v1/sales-orders creates a Draft order (201) without internal IDs", async () => {
    const deps = buildDeps([SALES_ORDER_PERMISSIONS.create]);
    const res = await request(buildApp(deps))
      .post("/api/v1/sales-orders")
      .send({
        companyUuid: COMPANY_UUID,
        customerUuid: CUSTOMER_UUID,
        orderNumber: "SO-2027-001",
        currencyUuid: CURRENCY_UUID,
        orderDate: "2027-02-15",
        requestedDeliveryDate: "2027-02-28",
        lines: [{ productUuid: PRODUCT_UUID, warehouseUuid: WAREHOUSE_UUID, quantityOrdered: "10", unitPrice: "100" }],
      });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe(SalesOrderStatus.Draft);
    expectNoHiddenFields(res.body.data);
  });

  it("POST /api/v1/sales-orders/from-quotation converts an Accepted Quotation (201)", async () => {
    const deps = buildDeps([SALES_ORDER_PERMISSIONS.create]);
    const accepted = buildQuotation({ status: QuotationStatus.Accepted });
    (deps.repository.findQuotationByUuid as jest.Mock).mockResolvedValue(accepted);

    const res = await request(buildApp(deps))
      .post("/api/v1/sales-orders/from-quotation")
      .send({
        quotationUuid: accepted.uuid,
        orderNumber: "SO-2027-002",
        orderDate: "2027-02-15",
        requestedDeliveryDate: "2027-02-28",
        warehouseUuid: WAREHOUSE_UUID,
      });

    expect(res.status).toBe(201);
    expectNoHiddenFields(res.body.data);
    expect(deps.repository.updateQuotation).toHaveBeenCalled();
  });

  it("fast-fails with 403 AUTHZ_PERMISSION_DENIED when permission is missing", async () => {
    const deps = buildDeps([]);
    const res = await request(buildApp(deps)).get("/api/v1/sales-orders").query({ companyUuid: COMPANY_UUID });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("AUTHZ_PERMISSION_DENIED");
    expect(deps.repository.listSalesOrdersByCompany).not.toHaveBeenCalled();
  });

  it("confirms and cancels Sales Orders, mapping credit limit and stock reservation errors", async () => {
    const deps = buildDeps(ALL_KEYS);
    const app = buildApp(deps);
    (deps.repository.findSalesOrderByUuid as jest.Mock).mockResolvedValue(buildSalesOrder());

    const ok = await request(app).post(`/api/v1/sales-orders/${ORDER_UUID}/confirm`).send({});
    expect(ok.status).toBe(200);
    expect(ok.body.data.status).toBe(SalesOrderStatus.Confirmed);

    (deps.repository.listCustomersByCompany as jest.Mock).mockResolvedValue([buildCustomer({ id: 1n, creditLimit: "1.0000" })]);
    const creditFail = await request(app).post(`/api/v1/sales-orders/${ORDER_UUID}/confirm`).send({});
    expect(creditFail.status).toBe(422);
    expect(creditFail.body.error.code).toBe("SLS_CREDIT_LIMIT_EXCEEDED");

    (deps.repository.findSalesOrderByUuid as jest.Mock).mockResolvedValue(buildSalesOrder({ status: SalesOrderStatus.Confirmed }));
    const cancel = await request(app).post(`/api/v1/sales-orders/${ORDER_UUID}/cancel`);
    expect(cancel.status).toBe(200);
    expect(cancel.body.data.status).toBe(SalesOrderStatus.Cancelled);
    expect(deps.inventoryStockReservation.releaseStock).toHaveBeenCalled();
  });
});
