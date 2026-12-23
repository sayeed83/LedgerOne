import express, { NextFunction, Request, Response } from "express";
import request from "supertest";
import { createCollectionRouter } from "../../../src/shared/sales";
import { COLLECTION_PERMISSIONS, CollectionPermissionKey } from "../../../src/shared/sales/business/collection-authorization";
import { SalesDependencies } from "../../../src/shared/sales/business/sales.composition";
import { InvoiceStatus } from "../../../src/shared/sales/domain/enums/invoice-status.enum";
import { PaymentMethod } from "../../../src/shared/sales/domain/enums/payment-method.enum";
import {
  ACTOR_USER_UUID,
  buildCollection,
  buildCustomer,
  buildInvoice,
  createFakeAuthorizationPermissionCheckContract,
  createPriceListLineDeps,
} from "../../../src/shared/sales/business/test-support/fixtures";

const TENANT_ID = 1n;
const CASH_ACCOUNT = "00000000-0000-0000-0000-00000000aa11";
const AR_ACCOUNT = "00000000-0000-0000-0000-00000000aa01";
const ALL_KEYS = Object.values(COLLECTION_PERMISSIONS) as CollectionPermissionKey[];

const CUSTOMER = buildCustomer({ id: 1n });
const INVOICE = buildInvoice({
  status: InvoiceStatus.Posted,
  totalAmount: "42.4800",
  paidAmount: "0.0000",
  creditedAmount: "0.0000",
});
const COLLECTION = buildCollection();

function buildDeps(grantedKeys?: readonly string[]): SalesDependencies {
  const base = createPriceListLineDeps();
  (base.repository.findCustomerByUuid as jest.Mock).mockResolvedValue(CUSTOMER);
  (base.repository.findInvoiceByUuid as jest.Mock).mockResolvedValue(INVOICE);
  (base.repository.findCollectionByNumber as jest.Mock).mockResolvedValue(null);
  (base.repository.createCollection as jest.Mock).mockResolvedValue(COLLECTION);
  (base.repository.findCollectionByUuid as jest.Mock).mockResolvedValue(COLLECTION);
  (base.repository.listCollectionsByCompany as jest.Mock).mockResolvedValue([COLLECTION]);
  (base.repository.listInvoicesByCompany as jest.Mock).mockResolvedValue([INVOICE]);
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
  app.use("/api/v1/collections", createCollectionRouter(deps));
  return app;
}

describe("Collection routes (Ch.53, ADR-016)", () => {
  it("POST /api/v1/collections creates a Collection (201) without internal IDs", async () => {
    const deps = buildDeps(ALL_KEYS);
    const res = await request(buildApp(deps))
      .post("/api/v1/collections")
      .send({
        companyUuid: CUSTOMER.companyUuid,
        customerUuid: CUSTOMER.uuid,
        collectionNumber: "COL-2027-001",
        currencyUuid: COLLECTION.currencyUuid,
        collectionDate: "2027-02-25",
        paymentMethod: PaymentMethod.BankTransfer,
        totalAmount: "42.48",
        cashOrBankAccountUuid: CASH_ACCOUNT,
        receivableAccountUuid: AR_ACCOUNT,
        allocations: [{ invoiceUuid: INVOICE.uuid, allocatedAmount: "42.48" }],
      });

    expect(res.status).toBe(201);
    expect(res.body.data.allocatedAmount).toBe("42.4800");
    expect(res.body.data.id).toBeUndefined();
    expect(res.body.data.customerId).toBeUndefined();
    expect(deps.accountingJournalPosting.createAndPostJournalEntry).toHaveBeenCalled();
  });

  it("GET /api/v1/collections/ar-aging matches static route ahead of /:collectionUuid", async () => {
    const deps = buildDeps([COLLECTION_PERMISSIONS.view]);
    const res = await request(buildApp(deps))
      .get("/api/v1/collections/ar-aging")
      .query({ companyUuid: CUSTOMER.companyUuid, asOfDate: "2027-03-01" });

    expect(res.status).toBe(200);
    expect(res.body.data.totalOutstanding).toBe("42.4800");
  });

  it("fast-fails with 403 AUTHZ_PERMISSION_DENIED when permission is missing", async () => {
    const deps = buildDeps([]);
    const res = await request(buildApp(deps)).get("/api/v1/collections").query({ companyUuid: CUSTOMER.companyUuid });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("AUTHZ_PERMISSION_DENIED");
    expect(deps.repository.listCollectionsByCompany).not.toHaveBeenCalled();
  });
});
