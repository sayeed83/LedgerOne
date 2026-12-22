// Presentation-layer integration tests for Chapter 46 Price List routes
// (05_CODING_STANDARDS.md Ch.10.6, 09_SECURITY_GUIDELINES.md AUTHZ-003,
// ADR-008). Exercises the real Express routers (`createPriceListRouter` and
// `createSalesRouter`) with fake dependencies and a lightweight test-only
// auth middleware that sets `req.user`/`req.tenantId` — mirroring how
// `jwt-auth.middleware.ts` + `current-tenant.middleware.ts` populate them at
// runtime — plus explicit `jwt-auth` 401 checks.
import express, { NextFunction, Request, Response } from "express";
import request from "supertest";
import { createJwtAuthMiddleware } from "../../../src/common/middleware/jwt-auth.middleware";
import { createCurrentTenantMiddleware } from "../../../src/common/middleware/current-tenant.middleware";
import { createPriceListRouter, createSalesRouter } from "../../../src/shared/sales";
import { PRICE_LIST_PERMISSIONS, PriceListPermissionKey } from "../../../src/shared/sales/business/price-list-authorization";
import { SalesDependencies } from "../../../src/shared/sales/business/sales.composition";
import {
  ACTOR_USER_UUID,
  buildCustomer,
  buildPriceList,
  buildPriceListLine,
  createFakeAuthorizationPermissionCheckContract,
  createPriceListLineDeps,
} from "../../../src/shared/sales/business/test-support/fixtures";
import {
  CompanyNotFoundError,
  CustomerNotFoundError,
  CustomerPriceListCompanyMismatchError,
  InvalidCompanyTimeZoneError,
  InvalidPriceListIdentityError,
  InvalidPriceListLineDateRangeError,
  InvalidPriceListLineMinimumQuantityError,
  InvalidPriceListLinePriceError,
  InvalidPriceResolutionQuantityError,
  PermissionDeniedError,
  PriceListAlreadyExistsError,
  PriceListCurrencyLockedError,
  PriceListLineBackdatedError,
  PriceListLineEndedError,
  PriceListLineImmutableError,
  PriceListLineNotEffectiveError,
  PriceListLineNotFoundError,
  PriceListLineOverlapError,
  PriceListNotFoundError,
  ProductCompanyMismatchError,
  ProductNotFoundError,
  ProductWithoutBaseUnitError,
} from "../../../src/shared/sales/business/sales-errors";
import { mapDomainErrorToHttp } from "../../../src/shared/sales/presentation/support/domain-error-http-mapping";

const TENANT_ID = 1n;
const COMPANY_UUID = buildPriceList().companyUuid;
const CURRENCY_UUID = buildPriceList().currencyUuid;
const PRICE_LIST_UUID = buildPriceList().uuid;
const PRODUCT_UUID = buildPriceListLine().productUuid;
const CUSTOMER_UUID = buildCustomer().uuid;
const FUTURE_LINE_UUID = "00000000-0000-0000-0000-000000000401";
const EFFECTIVE_LINE_UUID = "00000000-0000-0000-0000-000000000402";
const ALL_KEYS = Object.values(PRICE_LIST_PERMISSIONS) as PriceListPermissionKey[];

const day = (iso: string) => new Date(`${iso}T00:00:00.000Z`);

function buildDeps(grantedKeys?: readonly string[]): SalesDependencies {
  const base = createPriceListLineDeps();
  return {
    ...base,
    authorizationPermissionCheck: createFakeAuthorizationPermissionCheckContract(grantedKeys),
  };
}

function buildAuthenticatedApp(
  deps: SalesDependencies,
  identity: { tenantId: bigint; userUuid: string } | null = { tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID },
) {
  const app = express();
  app.use(express.json());
  if (identity) {
    app.use((req: Request, _res: Response, next: NextFunction) => {
      req.user = { userUuid: identity.userUuid, tenantId: identity.tenantId, tokenId: "tok-1" };
      req.tenantId = identity.tenantId;
      next();
    });
  }
  app.use("/api/v1/price-lists", createPriceListRouter(deps));
  app.use("/api/v1/customers", createSalesRouter(deps));
  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const message = err instanceof Error ? err.message : "Unexpected error";
    res.status(500).json({ error: { code: "INTERNAL_ERROR", message } });
  });
  return app;
}

function buildJwtProtectedApp(deps: SalesDependencies) {
  const app = express();
  app.use(express.json());
  const jwtAuth = createJwtAuthMiddleware({
    verifyAccessToken: (token: string) => {
      if (token === "valid-token") {
        return { sub: ACTOR_USER_UUID, tenantId: TENANT_ID.toString(), jti: "tok-1" };
      }
      throw new Error("Invalid token");
    },
  });
  const tenantContext = createCurrentTenantMiddleware({ rewriteHeaderAs: "decimal" });
  app.use("/api/v1/price-lists", jwtAuth, tenantContext, createPriceListRouter(deps));
  app.use("/api/v1/customers", jwtAuth, tenantContext, createSalesRouter(deps));
  return app;
}

function expectNothingTouched(deps: SalesDependencies) {
  for (const method of Object.values(deps.repository)) {
    expect(method).not.toHaveBeenCalled();
  }
  expect(deps.inventoryProductPricing.getProductPricingFacts).not.toHaveBeenCalled();
  expect(deps.organizationCompanyTimeZone.getCompanyTimeZone).not.toHaveBeenCalled();
  expect(deps.transactionRunner.run).not.toHaveBeenCalled();
}

function expectHiddenPriceListFieldsUndefined(data: Record<string, unknown>) {
  expect(Object.keys(data).sort()).toEqual(["companyUuid", "createdAt", "currencyUuid", "name", "updatedAt", "uuid"]);
  expect(data.id).toBeUndefined();
  expect(data.tenantId).toBeUndefined();
  expect(data.createdBy).toBeUndefined();
  expect(data.updatedBy).toBeUndefined();
  expect(data.deletedAt).toBeUndefined();
}

function expectHiddenLineFieldsUndefined(data: Record<string, unknown>) {
  expect(Object.keys(data).sort()).toEqual([
    "createdAt",
    "effectiveEndDate",
    "effectiveStartDate",
    "minimumQuantity",
    "price",
    "productUuid",
    "updatedAt",
    "uuid",
  ]);
  expect(data.id).toBeUndefined();
  expect(data.tenantId).toBeUndefined();
  expect(data.priceListId).toBeUndefined();
  expect(data.createdBy).toBeUndefined();
  expect(data.updatedBy).toBeUndefined();
  expect(data.deletedAt).toBeUndefined();
}

interface RouteCase {
  name: string;
  key: PriceListPermissionKey;
  arrange: (deps: SalesDependencies) => void;
  send: (app: express.Express) => request.Test;
  expectedStatus: number;
}

const futureLine = buildPriceListLine({ uuid: FUTURE_LINE_UUID, effectiveStartDate: day("2027-03-01") });
const effectiveLine = buildPriceListLine({ uuid: EFFECTIVE_LINE_UUID, effectiveStartDate: day("2027-01-01") });

const ROUTE_CASES: RouteCase[] = [
  {
    name: "GET /api/v1/price-lists",
    key: PRICE_LIST_PERMISSIONS.view,
    arrange: (deps) => {
      (deps.repository.listPriceListsByCompany as jest.Mock).mockResolvedValue([buildPriceList()]);
    },
    send: (app) => request(app).get("/api/v1/price-lists").query({ companyUuid: COMPANY_UUID }),
    expectedStatus: 200,
  },
  {
    name: "GET /api/v1/price-lists/:priceListUuid",
    key: PRICE_LIST_PERMISSIONS.view,
    arrange: () => undefined,
    send: (app) => request(app).get(`/api/v1/price-lists/${PRICE_LIST_UUID}`),
    expectedStatus: 200,
  },
  {
    name: "GET /api/v1/price-lists/:priceListUuid/lines",
    key: PRICE_LIST_PERMISSIONS.view,
    arrange: (deps) => {
      (deps.repository.listPriceListLines as jest.Mock).mockResolvedValue([buildPriceListLine()]);
    },
    send: (app) => request(app).get(`/api/v1/price-lists/${PRICE_LIST_UUID}/lines`),
    expectedStatus: 200,
  },
  {
    name: "POST /api/v1/price-lists",
    key: PRICE_LIST_PERMISSIONS.create,
    arrange: (deps) => {
      (deps.organizationCompanyTimeZone.getCompanyTimeZone as jest.Mock).mockResolvedValue({
        companyUuid: COMPANY_UUID,
        timeZone: "UTC",
      });
      (deps.repository.findPriceListByName as jest.Mock).mockResolvedValue(null);
      (deps.repository.createPriceList as jest.Mock).mockResolvedValue(buildPriceList());
    },
    send: (app) =>
      request(app).post("/api/v1/price-lists").send({
        companyUuid: COMPANY_UUID,
        name: "Wholesale",
        currencyUuid: CURRENCY_UUID,
      }),
    expectedStatus: 201,
  },
  {
    name: "PUT /api/v1/price-lists/:priceListUuid",
    key: PRICE_LIST_PERMISSIONS.edit,
    arrange: (deps) => {
      (deps.repository.findPriceListByName as jest.Mock).mockResolvedValue(null);
      (deps.repository.updatePriceList as jest.Mock).mockResolvedValue(buildPriceList({ name: "Retail" }));
    },
    send: (app) => request(app).put(`/api/v1/price-lists/${PRICE_LIST_UUID}`).send({ name: "Retail" }),
    expectedStatus: 200,
  },
  {
    name: "PUT /api/v1/customers/:customerUuid/price-list",
    key: PRICE_LIST_PERMISSIONS.customerAssignPriceList,
    arrange: (deps) => {
      (deps.repository.findCustomerByUuid as jest.Mock).mockResolvedValue(buildCustomer());
      (deps.repository.updateCustomer as jest.Mock).mockResolvedValue(buildCustomer({ priceListId: 10n }));
    },
    send: (app) =>
      request(app).put(`/api/v1/customers/${CUSTOMER_UUID}/price-list`).send({ priceListUuid: PRICE_LIST_UUID }),
    expectedStatus: 200,
  },
  {
    name: "POST /api/v1/price-lists/:priceListUuid/lines",
    key: PRICE_LIST_PERMISSIONS.lineCreate,
    arrange: () => undefined,
    send: (app) =>
      request(app).post(`/api/v1/price-lists/${PRICE_LIST_UUID}/lines`).send({
        productUuid: PRODUCT_UUID,
        price: "0.08",
        minimumQuantity: "1",
        effectiveStartDate: "2027-03-01",
      }),
    expectedStatus: 201,
  },
  {
    name: "PUT /api/v1/price-lists/:priceListUuid/lines/:lineUuid",
    key: PRICE_LIST_PERMISSIONS.lineEdit,
    arrange: (deps) => {
      (deps.repository.findPriceListLineByUuid as jest.Mock).mockResolvedValue(futureLine);
    },
    send: (app) =>
      request(app)
        .put(`/api/v1/price-lists/${PRICE_LIST_UUID}/lines/${FUTURE_LINE_UUID}`)
        .send({ price: "0.09" }),
    expectedStatus: 200,
  },
  {
    name: "DELETE /api/v1/price-lists/:priceListUuid/lines/:lineUuid",
    key: PRICE_LIST_PERMISSIONS.lineDelete,
    arrange: (deps) => {
      (deps.repository.findPriceListLineByUuid as jest.Mock).mockResolvedValue(futureLine);
    },
    send: (app) => request(app).delete(`/api/v1/price-lists/${PRICE_LIST_UUID}/lines/${FUTURE_LINE_UUID}`),
    expectedStatus: 204,
  },
  {
    name: "PUT /api/v1/price-lists/:priceListUuid/lines/:lineUuid/end-date",
    key: PRICE_LIST_PERMISSIONS.lineEdit,
    arrange: (deps) => {
      (deps.repository.findPriceListLineByUuid as jest.Mock).mockResolvedValue(effectiveLine);
    },
    send: (app) =>
      request(app)
        .put(`/api/v1/price-lists/${PRICE_LIST_UUID}/lines/${EFFECTIVE_LINE_UUID}/end-date`)
        .send({ effectiveEndDate: "2027-03-31" }),
    expectedStatus: 200,
  },
  {
    name: "POST /api/v1/price-lists/:priceListUuid/lines/:lineUuid/replace",
    key: PRICE_LIST_PERMISSIONS.lineReplace,
    arrange: (deps) => {
      (deps.repository.findPriceListLineByUuid as jest.Mock).mockResolvedValue(effectiveLine);
    },
    send: (app) =>
      request(app)
        .post(`/api/v1/price-lists/${PRICE_LIST_UUID}/lines/${EFFECTIVE_LINE_UUID}/replace`)
        .send({ price: "0.07", effectiveStartDate: "2027-04-01" }),
    expectedStatus: 200,
  },
  {
    name: "GET /api/v1/price-lists/:priceListUuid/resolve",
    key: PRICE_LIST_PERMISSIONS.view,
    arrange: (deps) => {
      (deps.repository.listPriceListLines as jest.Mock).mockResolvedValue([buildPriceListLine()]);
    },
    send: (app) =>
      request(app)
        .get(`/api/v1/price-lists/${PRICE_LIST_UUID}/resolve`)
        .query({ productUuid: PRODUCT_UUID, quantity: "5", transactionDate: "2027-02-15" }),
    expectedStatus: 200,
  },
];

describe("Price List routes (Ch.46 Presentation/API Authorization)", () => {
  describe("authentication and server-derived identity", () => {
    it("returns 401 when the Authorization header is missing", async () => {
      const deps = buildDeps(ALL_KEYS);
      const res = await request(buildJwtProtectedApp(deps))
        .post("/api/v1/price-lists")
        .send({ companyUuid: COMPANY_UUID, name: "Wholesale", currencyUuid: CURRENCY_UUID });

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe("AUTH_MISSING_TOKEN");
      expect(deps.authorizationPermissionCheck.hasPermission).not.toHaveBeenCalled();
      expectNothingTouched(deps);
    });

    it("returns 401 when the Bearer token is invalid", async () => {
      const deps = buildDeps(ALL_KEYS);
      const res = await request(buildJwtProtectedApp(deps))
        .post("/api/v1/price-lists")
        .set("Authorization", "Bearer bad-token")
        .send({ companyUuid: COMPANY_UUID, name: "Wholesale", currencyUuid: CURRENCY_UUID });

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe("AUTH_INVALID_TOKEN");
      expectNothingTouched(deps);
    });

    it("ignores spoofed X-Tenant-Id header and body tenantId/userUuid values", async () => {
      const deps = buildDeps([PRICE_LIST_PERMISSIONS.create]);
      (deps.organizationCompanyTimeZone.getCompanyTimeZone as jest.Mock).mockResolvedValue({
        companyUuid: COMPANY_UUID,
        timeZone: "UTC",
      });
      (deps.repository.findPriceListByName as jest.Mock).mockResolvedValue(null);
      (deps.repository.createPriceList as jest.Mock).mockResolvedValue(buildPriceList());

      const res = await request(buildJwtProtectedApp(deps))
        .post("/api/v1/price-lists")
        .set("Authorization", "Bearer valid-token")
        .set("X-Tenant-Id", "999999")
        .send({
          tenantId: "999999",
          userUuid: "00000000-0000-0000-0000-000000009999",
          companyUuid: COMPANY_UUID,
          name: "Wholesale",
          currencyUuid: CURRENCY_UUID,
        });

      expect(res.status).toBe(201);
      expect(deps.authorizationPermissionCheck.hasPermission).toHaveBeenCalledWith({
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        permissionKey: PRICE_LIST_PERMISSIONS.create,
      });
      expect(deps.repository.createPriceList).toHaveBeenCalledWith(TENANT_ID, {
        companyUuid: COMPANY_UUID,
        name: "Wholesale",
        currencyUuid: CURRENCY_UUID,
        createdBy: null,
      });
    });

    it("fails closed with 500 when mounted without auth/tenant middleware", async () => {
      const deps = buildDeps(ALL_KEYS);
      const res = await request(buildAuthenticatedApp(deps, null))
        .post("/api/v1/price-lists")
        .send({ companyUuid: COMPANY_UUID, name: "Wholesale", currencyUuid: CURRENCY_UUID });

      expect(res.status).toBe(500);
      expect(res.body.error.code).toBe("PERMISSION_CONTEXT_MISCONFIGURED");
      expectNothingTouched(deps);
    });
  });

  describe.each(ROUTE_CASES)("$name requires $key", ({ key, arrange, send, expectedStatus }) => {
    it("returns 403 fast-fail before invoking Business or touching any dependency when permission is missing", async () => {
      const deps = buildDeps(ALL_KEYS.filter((k) => k !== key));
      arrange(deps);

      const res = await send(buildAuthenticatedApp(deps));

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe("AUTHZ_PERMISSION_DENIED");
      expect(deps.authorizationPermissionCheck.hasPermission).toHaveBeenCalledTimes(1);
      expect(deps.authorizationPermissionCheck.hasPermission).toHaveBeenCalledWith({
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        permissionKey: key,
      });
      expectNothingTouched(deps);
    });

    it("succeeds when granted and runs BOTH Presentation fast-fail and Business authoritative checks (AUTHZ-003)", async () => {
      const deps = buildDeps([key]);
      arrange(deps);

      const res = await send(buildAuthenticatedApp(deps));

      expect(res.status).toBe(expectedStatus);
      expect(deps.authorizationPermissionCheck.hasPermission).toHaveBeenCalledTimes(2);
      expect(deps.authorizationPermissionCheck.hasPermission).toHaveBeenNthCalledWith(1, {
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        permissionKey: key,
      });
      expect(deps.authorizationPermissionCheck.hasPermission).toHaveBeenNthCalledWith(2, {
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        permissionKey: key,
      });
    });

    it("still returns 403 if Presentation fast-fail allows but Business authoritative re-check denies", async () => {
      const deps = buildDeps([key]);
      arrange(deps);
      (deps.authorizationPermissionCheck.hasPermission as jest.Mock)
        .mockResolvedValueOnce(true)
        .mockResolvedValueOnce(false);

      const res = await send(buildAuthenticatedApp(deps));

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe("AUTHZ_PERMISSION_DENIED");
      expect(deps.authorizationPermissionCheck.hasPermission).toHaveBeenCalledTimes(2);
      expectNothingTouched(deps);
    });
  });

  describe("response shapes and endpoint behavior", () => {
    it("POST /api/v1/price-lists returns 201 with only business fields", async () => {
      const deps = buildDeps([PRICE_LIST_PERMISSIONS.create]);
      const created = buildPriceList();
      (deps.organizationCompanyTimeZone.getCompanyTimeZone as jest.Mock).mockResolvedValue({
        companyUuid: COMPANY_UUID,
        timeZone: "UTC",
      });
      (deps.repository.findPriceListByName as jest.Mock).mockResolvedValue(null);
      (deps.repository.createPriceList as jest.Mock).mockResolvedValue(created);

      const res = await request(buildAuthenticatedApp(deps))
        .post("/api/v1/price-lists")
        .send({ companyUuid: COMPANY_UUID, name: "Wholesale", currencyUuid: CURRENCY_UUID });

      expect(res.status).toBe(201);
      expect(res.body.data).toEqual({
        uuid: created.uuid,
        companyUuid: created.companyUuid,
        name: created.name,
        currencyUuid: created.currencyUuid,
        createdAt: created.createdAt.toISOString(),
        updatedAt: created.updatedAt.toISOString(),
      });
      expectHiddenPriceListFieldsUndefined(res.body.data);
    });

    it("PUT /api/v1/customers/:customerUuid/price-list clears assignment when priceListUuid is null", async () => {
      const deps = buildDeps([PRICE_LIST_PERMISSIONS.customerAssignPriceList]);
      const customer = buildCustomer({ priceListId: null });
      (deps.repository.findCustomerByUuid as jest.Mock).mockResolvedValue(customer);
      (deps.repository.updateCustomer as jest.Mock).mockResolvedValue(customer);

      const res = await request(buildAuthenticatedApp(deps))
        .put(`/api/v1/customers/${CUSTOMER_UUID}/price-list`)
        .send({ priceListUuid: null });

      expect(res.status).toBe(200);
      expect(res.body.data.priceListId).toBeUndefined();
      expect(deps.repository.updateCustomer).toHaveBeenCalledWith(TENANT_ID, CUSTOMER_UUID, {
        priceListId: null,
        updatedBy: null,
      });
    });

    it("POST /api/v1/price-lists/:priceListUuid/lines returns 201 with YYYY-MM-DD dates and no internal fields", async () => {
      const deps = buildDeps([PRICE_LIST_PERMISSIONS.lineCreate]);
      const res = await request(buildAuthenticatedApp(deps))
        .post(`/api/v1/price-lists/${PRICE_LIST_UUID}/lines`)
        .send({
          productUuid: PRODUCT_UUID,
          price: "0.08",
          minimumQuantity: "1",
          effectiveStartDate: "2027-03-01",
          effectiveEndDate: null,
        });

      expect(res.status).toBe(201);
      expect(res.body.data.effectiveStartDate).toBe("2027-03-01");
      expect(res.body.data.effectiveEndDate).toBeNull();
      expectHiddenLineFieldsUndefined(res.body.data);
    });

    it("DELETE /api/v1/price-lists/:priceListUuid/lines/:lineUuid returns 204 with empty body", async () => {
      const deps = buildDeps([PRICE_LIST_PERMISSIONS.lineDelete]);
      (deps.repository.findPriceListLineByUuid as jest.Mock).mockResolvedValue(futureLine);

      const res = await request(buildAuthenticatedApp(deps)).delete(
        `/api/v1/price-lists/${PRICE_LIST_UUID}/lines/${FUTURE_LINE_UUID}`,
      );

      expect(res.status).toBe(204);
      expect(res.text).toBe("");
      expect(deps.repository.removePriceListLine).toHaveBeenCalledWith(TENANT_ID, FUTURE_LINE_UUID);
    });

    it("PUT /api/v1/price-lists/:priceListUuid/lines/:lineUuid/end-date accepts explicit null to make line open-ended", async () => {
      const deps = buildDeps([PRICE_LIST_PERMISSIONS.lineEdit]);
      const bounded = buildPriceListLine({
        uuid: EFFECTIVE_LINE_UUID,
        effectiveStartDate: day("2027-01-01"),
        effectiveEndDate: day("2027-06-30"),
      });
      (deps.repository.findPriceListLineByUuid as jest.Mock).mockResolvedValue(bounded);

      const res = await request(buildAuthenticatedApp(deps))
        .put(`/api/v1/price-lists/${PRICE_LIST_UUID}/lines/${EFFECTIVE_LINE_UUID}/end-date`)
        .send({ effectiveEndDate: null });

      expect(res.status).toBe(200);
      expect(res.body.data.effectiveEndDate).toBeNull();
      expectHiddenLineFieldsUndefined(res.body.data);
    });

    it("POST /api/v1/price-lists/:priceListUuid/lines/:lineUuid/replace returns endedLine and replacementLine", async () => {
      const deps = buildDeps([PRICE_LIST_PERMISSIONS.lineReplace]);
      (deps.repository.findPriceListLineByUuid as jest.Mock).mockResolvedValue(effectiveLine);

      const res = await request(buildAuthenticatedApp(deps))
        .post(`/api/v1/price-lists/${PRICE_LIST_UUID}/lines/${EFFECTIVE_LINE_UUID}/replace`)
        .send({ price: "0.07", effectiveStartDate: "2027-04-01" });

      expect(res.status).toBe(200);
      expect(res.body.data.endedLine.effectiveEndDate).toBe("2027-03-31");
      expect(res.body.data.replacementLine.effectiveStartDate).toBe("2027-04-01");
      expect(res.body.data.replacementLine.price).toBe("0.07");
      expectHiddenLineFieldsUndefined(res.body.data.endedLine);
      expectHiddenLineFieldsUndefined(res.body.data.replacementLine);
    });

    it("GET /api/v1/price-lists/:priceListUuid/resolve returns { data: null } when no line applies", async () => {
      const deps = buildDeps([PRICE_LIST_PERMISSIONS.view]);
      (deps.repository.listPriceListLines as jest.Mock).mockResolvedValue([]);

      const res = await request(buildAuthenticatedApp(deps))
        .get(`/api/v1/price-lists/${PRICE_LIST_UUID}/resolve`)
        .query({ productUuid: PRODUCT_UUID, quantity: "5", transactionDate: "2027-02-15" });

      expect(res.status).toBe(200);
      expect(res.body).toEqual({ data: null });
    });

    it("GET /api/v1/price-lists returns array with only business fields and passes companyUuid", async () => {
      const deps = buildDeps([PRICE_LIST_PERMISSIONS.view]);
      const priceList = buildPriceList();
      (deps.repository.listPriceListsByCompany as jest.Mock).mockResolvedValue([priceList]);

      const res = await request(buildAuthenticatedApp(deps))
        .get("/api/v1/price-lists")
        .query({ companyUuid: COMPANY_UUID });

      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
      expectHiddenPriceListFieldsUndefined(res.body.data[0]);
      expect(deps.repository.listPriceListsByCompany).toHaveBeenCalledWith(TENANT_ID, COMPANY_UUID);
    });

    it("GET /api/v1/price-lists/:priceListUuid/lines filters by optional productUuid and hides internal fields", async () => {
      const deps = buildDeps([PRICE_LIST_PERMISSIONS.view]);
      const line = buildPriceListLine();
      (deps.repository.listPriceListLines as jest.Mock).mockResolvedValue([line]);

      const res = await request(buildAuthenticatedApp(deps))
        .get(`/api/v1/price-lists/${PRICE_LIST_UUID}/lines`)
        .query({ productUuid: PRODUCT_UUID });

      expect(res.status).toBe(200);
      expect(res.body.data).toHaveLength(1);
      expectHiddenLineFieldsUndefined(res.body.data[0]);
      expect(deps.repository.listPriceListLines).toHaveBeenCalledWith(TENANT_ID, buildPriceList().id, PRODUCT_UUID);
    });
  });

  describe("request validation (422 VALIDATION_ERROR)", () => {
    it("rejects malformed UUID params and body fields", async () => {
      const deps = buildDeps(ALL_KEYS);
      const res = await request(buildAuthenticatedApp(deps))
        .post("/api/v1/price-lists/not-a-uuid/lines")
        .send({
          productUuid: PRODUCT_UUID,
          price: "0.08",
          minimumQuantity: "1",
          effectiveStartDate: "2027-03-01",
        });

      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe("VALIDATION_ERROR");
      expectNothingTouched(deps);
    });

    it("rejects invalid calendar dates and timestamps instead of normalizing them", async () => {
      const deps = buildDeps(ALL_KEYS);
      const badDateRes = await request(buildAuthenticatedApp(deps))
        .post(`/api/v1/price-lists/${PRICE_LIST_UUID}/lines`)
        .send({
          productUuid: PRODUCT_UUID,
          price: "0.08",
          minimumQuantity: "1",
          effectiveStartDate: "2027-02-30",
        });
      const timestampRes = await request(buildAuthenticatedApp(deps))
        .get(`/api/v1/price-lists/${PRICE_LIST_UUID}/resolve`)
        .query({ productUuid: PRODUCT_UUID, quantity: "5", transactionDate: "2027-02-15T12:00:00Z" });

      expect(badDateRes.status).toBe(422);
      expect(badDateRes.body.error.code).toBe("VALIDATION_ERROR");
      expect(timestampRes.status).toBe(422);
      expect(timestampRes.body.error.code).toBe("VALIDATION_ERROR");
      expectNothingTouched(deps);
    });

    it("rejects missing required query params on resolve", async () => {
      const deps = buildDeps(ALL_KEYS);
      const res = await request(buildAuthenticatedApp(deps))
        .get(`/api/v1/price-lists/${PRICE_LIST_UUID}/resolve`)
        .query({ productUuid: PRODUCT_UUID });

      expect(res.status).toBe(422);
      expect(res.body.error.code).toBe("VALIDATION_ERROR");
      expectNothingTouched(deps);
    });
  });

  describe("domain error HTTP mapping", () => {
    it("maps ProductWithoutBaseUnitError, overlap, currency lock, and immutability errors via live routes", async () => {
      const deps = buildDeps(ALL_KEYS);
      const app = buildAuthenticatedApp(deps);

      (deps.inventoryProductPricing.getProductPricingFacts as jest.Mock).mockResolvedValue({
        productUuid: PRODUCT_UUID,
        companyUuid: COMPANY_UUID,
        hasBaseUnit: false,
      });
      const noBaseUnit = await request(app)
        .post(`/api/v1/price-lists/${PRICE_LIST_UUID}/lines`)
        .send({ productUuid: PRODUCT_UUID, price: "1", minimumQuantity: "1", effectiveStartDate: "2027-03-01" });
      expect(noBaseUnit.status).toBe(422);
      expect(noBaseUnit.body.error.code).toBe("SLS_PRODUCT_WITHOUT_BASE_UNIT");

      (deps.repository.listPriceListLines as jest.Mock).mockResolvedValue([buildPriceListLine()]);
      const currencyLocked = await request(app)
        .put(`/api/v1/price-lists/${PRICE_LIST_UUID}`)
        .send({ currencyUuid: "00000000-0000-0000-0000-000000000901" });
      expect(currencyLocked.status).toBe(409);
      expect(currencyLocked.body.error.code).toBe("SLS_PRICE_LIST_CURRENCY_LOCKED");

      (deps.repository.findPriceListLineByUuid as jest.Mock).mockResolvedValue(effectiveLine);
      const immutable = await request(app)
        .delete(`/api/v1/price-lists/${PRICE_LIST_UUID}/lines/${EFFECTIVE_LINE_UUID}`);
      expect(immutable.status).toBe(409);
      expect(immutable.body.error.code).toBe("SLS_PRICE_LIST_LINE_IMMUTABLE");

      (deps.inventoryProductPricing.getProductPricingFacts as jest.Mock).mockResolvedValue({
        productUuid: PRODUCT_UUID,
        companyUuid: COMPANY_UUID,
        hasBaseUnit: true,
      });
      const overlap = await request(app)
        .post(`/api/v1/price-lists/${PRICE_LIST_UUID}/lines`)
        .send({ productUuid: PRODUCT_UUID, price: "0.09", minimumQuantity: "1", effectiveStartDate: "2027-03-01" });
      expect(overlap.status).toBe(409);
      expect(overlap.body.error.code).toBe("SLS_PRICE_LIST_LINE_OVERLAP");
    });

    it.each([
      [new PermissionDeniedError(ACTOR_USER_UUID, "sales.price_list.view"), 403, "AUTHZ_PERMISSION_DENIED"],
      [new CustomerNotFoundError(CUSTOMER_UUID), 404, "SLS_CUSTOMER_NOT_FOUND"],
      [new PriceListNotFoundError(PRICE_LIST_UUID), 404, "SLS_PRICE_LIST_NOT_FOUND"],
      [new PriceListLineNotFoundError(FUTURE_LINE_UUID), 404, "SLS_PRICE_LIST_LINE_NOT_FOUND"],
      [new CompanyNotFoundError(COMPANY_UUID), 404, "SLS_COMPANY_NOT_FOUND"],
      [new ProductNotFoundError(PRODUCT_UUID), 404, "SLS_PRODUCT_NOT_FOUND"],
      [new PriceListAlreadyExistsError(COMPANY_UUID, "Wholesale"), 409, "SLS_PRICE_LIST_ALREADY_EXISTS"],
      [new PriceListCurrencyLockedError(PRICE_LIST_UUID), 409, "SLS_PRICE_LIST_CURRENCY_LOCKED"],
      [new PriceListLineOverlapError(PRODUCT_UUID, "1", EFFECTIVE_LINE_UUID), 409, "SLS_PRICE_LIST_LINE_OVERLAP"],
      [new PriceListLineImmutableError(EFFECTIVE_LINE_UUID), 409, "SLS_PRICE_LIST_LINE_IMMUTABLE"],
      [new PriceListLineEndedError(EFFECTIVE_LINE_UUID), 409, "SLS_PRICE_LIST_LINE_ENDED"],
      [new PriceListLineNotEffectiveError(FUTURE_LINE_UUID), 409, "SLS_PRICE_LIST_LINE_NOT_EFFECTIVE"],
      [new CustomerPriceListCompanyMismatchError(CUSTOMER_UUID, PRICE_LIST_UUID), 422, "SLS_CUSTOMER_PRICE_LIST_COMPANY_MISMATCH"],
      [new ProductCompanyMismatchError(PRODUCT_UUID, PRICE_LIST_UUID), 422, "SLS_PRODUCT_COMPANY_MISMATCH"],
      [new ProductWithoutBaseUnitError(PRODUCT_UUID), 422, "SLS_PRODUCT_WITHOUT_BASE_UNIT"],
      [new InvalidCompanyTimeZoneError(COMPANY_UUID, "Mars/Phobos"), 422, "SLS_INVALID_COMPANY_TIME_ZONE"],
      [new InvalidPriceListIdentityError("name"), 422, "SLS_INVALID_PRICE_LIST_IDENTITY"],
      [new InvalidPriceListLinePriceError("-1"), 422, "SLS_INVALID_PRICE_LIST_LINE_PRICE"],
      [new InvalidPriceListLineMinimumQuantityError("0"), 422, "SLS_INVALID_PRICE_LIST_LINE_MINIMUM_QUANTITY"],
      [new InvalidPriceListLineDateRangeError("2027-05-01", "2027-04-01"), 422, "SLS_INVALID_PRICE_LIST_LINE_DATE_RANGE"],
      [new PriceListLineBackdatedError("2027-01-01", "2027-02-15"), 422, "SLS_PRICE_LIST_LINE_BACKDATED"],
      [new InvalidPriceResolutionQuantityError("-5"), 422, "SLS_INVALID_PRICE_RESOLUTION_QUANTITY"],
    ])("maps %p to HTTP %i %s", (error, status, code) => {
      expect(mapDomainErrorToHttp(error)).toEqual({ status, code });
    });
  });

  it("propagates Authorization/infrastructure errors to Express error handling instead of returning 403", async () => {
    const deps = buildDeps(ALL_KEYS);
    (deps.authorizationPermissionCheck.hasPermission as jest.Mock).mockRejectedValue(
      new Error("authorization store unavailable"),
    );

    const res = await request(buildAuthenticatedApp(deps))
      .put(`/api/v1/price-lists/${PRICE_LIST_UUID}`)
      .send({ name: "Retail" });

    expect(res.status).toBe(500);
    expect(res.body.error.code).toBe("INTERNAL_ERROR");
    expectNothingTouched(deps);
  });
});
