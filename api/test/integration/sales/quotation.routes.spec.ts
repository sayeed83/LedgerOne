import express, { NextFunction, Request, Response } from "express";
import request from "supertest";
import { createQuotationRouter } from "../../../src/shared/sales";
import { QUOTATION_PERMISSIONS, QuotationPermissionKey } from "../../../src/shared/sales/business/quotation-authorization";
import { SalesDependencies } from "../../../src/shared/sales/business/sales.composition";
import { QuotationStatus } from "../../../src/shared/sales/domain/enums/quotation-status.enum";
import {
  ACTOR_USER_UUID,
  buildCustomer,
  buildPriceList,
  buildPriceListLine,
  buildQuotation,
  createFakeAuthorizationPermissionCheckContract,
  createPriceListLineDeps,
} from "../../../src/shared/sales/business/test-support/fixtures";

const TENANT_ID = 1n;
const COMPANY_UUID = buildPriceList().companyUuid;
const CURRENCY_UUID = buildPriceList().currencyUuid;
const CUSTOMER_UUID = buildCustomer().uuid;
const PRICE_LIST_UUID = buildPriceList().uuid;
const PRODUCT_UUID = buildPriceListLine().productUuid;
const QUOTATION_UUID = buildQuotation().uuid;
const ALL_KEYS = Object.values(QUOTATION_PERMISSIONS) as QuotationPermissionKey[];
const day = (iso: string) => new Date(`${iso}T00:00:00.000Z`);

function buildDeps(grantedKeys?: readonly string[]): SalesDependencies {
  const base = createPriceListLineDeps({ now: new Date("2027-02-15T12:00:00.000Z") });
  (base.repository.findCustomerByUuid as jest.Mock).mockResolvedValue(buildCustomer());
  (base.repository.findQuotationByNumber as jest.Mock).mockResolvedValue(null);
  (base.repository.listPriceListLines as jest.Mock).mockResolvedValue([
    buildPriceListLine({ price: "0.06", minimumQuantity: "100", effectiveStartDate: day("2027-01-01"), effectiveEndDate: null }),
  ]);
  (base.repository.createQuotation as jest.Mock).mockResolvedValue(buildQuotation());
  (base.repository.updateQuotation as jest.Mock).mockImplementation(async (_t, _u, props) =>
    buildQuotation({ ...(props.status ? { status: props.status } : {}) }),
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
  app.use("/api/v1/quotations", createQuotationRouter(deps));
  return app;
}

function expectNoHiddenFields(data: Record<string, unknown>) {
  expect(data.id).toBeUndefined();
  expect(data.tenantId).toBeUndefined();
  expect(data.customerId).toBeUndefined();
  expect(data.previousQuotationId).toBeUndefined();
  expect(data.createdBy).toBeUndefined();
  expect(data.updatedBy).toBeUndefined();
  expect(data.deletedAt).toBeUndefined();
}

describe("Quotation routes (Ch.47, ADR-010)", () => {
  it("POST /api/v1/quotations creates a Draft Quotation (201) and hides internal IDs", async () => {
    const deps = buildDeps([QUOTATION_PERMISSIONS.create]);
    const res = await request(buildApp(deps))
      .post("/api/v1/quotations")
      .send({
        companyUuid: COMPANY_UUID,
        customerUuid: CUSTOMER_UUID,
        quotationNumber: "QTN-2027-001",
        currencyUuid: CURRENCY_UUID,
        quotationDate: "2027-02-15",
        validUntil: "2027-03-17",
        lines: [{ productUuid: PRODUCT_UUID, priceListUuid: PRICE_LIST_UUID, quantity: "1000" }],
      });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe(QuotationStatus.Draft);
    expect(res.body.data.quotationDate).toBe("2027-02-15");
    expect(res.body.data.validUntil).toBe("2027-03-17");
    expectNoHiddenFields(res.body.data);
  });

  it("fast-fails with 403 AUTHZ_PERMISSION_DENIED when permission is missing", async () => {
    const deps = buildDeps([]);
    const res = await request(buildApp(deps)).get("/api/v1/quotations").query({ companyUuid: COMPANY_UUID });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("AUTHZ_PERMISSION_DENIED");
    expect(deps.repository.listQuotationsByCompany).not.toHaveBeenCalled();
  });

  it("returns 422 on invalid calendar date and empty lines", async () => {
    const deps = buildDeps(ALL_KEYS);
    const res = await request(buildApp(deps))
      .post("/api/v1/quotations")
      .send({
        companyUuid: COMPANY_UUID,
        customerUuid: CUSTOMER_UUID,
        quotationNumber: "QTN-2027-001",
        currencyUuid: CURRENCY_UUID,
        quotationDate: "2027-02-30",
        validUntil: "2027-03-17",
        lines: [],
      });

    expect(res.status).toBe(422);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("GET /api/v1/quotations and GET /:quotationUuid return sanitized Quotation data", async () => {
    const deps = buildDeps([QUOTATION_PERMISSIONS.view]);
    const quote = buildQuotation();
    (deps.repository.listQuotationsByCompany as jest.Mock).mockResolvedValue([quote]);
    (deps.repository.findQuotationByUuid as jest.Mock).mockResolvedValue(quote);

    const listRes = await request(buildApp(deps)).get("/api/v1/quotations").query({ companyUuid: COMPANY_UUID });
    const getRes = await request(buildApp(deps)).get(`/api/v1/quotations/${QUOTATION_UUID}`);

    expect(listRes.status).toBe(200);
    expect(listRes.body.data).toHaveLength(1);
    expectNoHiddenFields(listRes.body.data[0]);
    expect(getRes.status).toBe(200);
    expectNoHiddenFields(getRes.body.data);
  });

  it("handles send/accept/reject/expire lifecycle endpoints and maps QuotationExpiredError to 409", async () => {
    const deps = buildDeps([QUOTATION_PERMISSIONS.send, QUOTATION_PERMISSIONS.respond]);
    const app = buildApp(deps);

    (deps.repository.findQuotationByUuid as jest.Mock).mockResolvedValue(buildQuotation({ status: QuotationStatus.Draft }));
    expect((await request(app).post(`/api/v1/quotations/${QUOTATION_UUID}/send`)).status).toBe(200);

    (deps.repository.findQuotationByUuid as jest.Mock).mockResolvedValue(
      buildQuotation({ status: QuotationStatus.Sent, validUntil: day("2027-03-01") }),
    );
    expect((await request(app).post(`/api/v1/quotations/${QUOTATION_UUID}/accept`)).status).toBe(200);
    expect((await request(app).post(`/api/v1/quotations/${QUOTATION_UUID}/reject`)).status).toBe(200);

    (deps.repository.findQuotationByUuid as jest.Mock).mockResolvedValue(
      buildQuotation({ status: QuotationStatus.Sent, validUntil: day("2027-02-01") }),
    );
    const expiredAccept = await request(app).post(`/api/v1/quotations/${QUOTATION_UUID}/accept`);
    expect(expiredAccept.status).toBe(409);
    expect(expiredAccept.body.error.code).toBe("SLS_QUOTATION_EXPIRED");
    expect((await request(app).post(`/api/v1/quotations/${QUOTATION_UUID}/expire`)).status).toBe(200);
  });
});
