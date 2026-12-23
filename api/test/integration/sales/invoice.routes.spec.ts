import express, { NextFunction, Request, Response } from "express";
import request from "supertest";
import { createInvoiceRouter } from "../../../src/shared/sales";
import { INVOICE_PERMISSIONS, InvoicePermissionKey } from "../../../src/shared/sales/business/invoice-authorization";
import { SalesDependencies } from "../../../src/shared/sales/business/sales.composition";
import { InvoiceStatus } from "../../../src/shared/sales/domain/enums/invoice-status.enum";
import { SalesOrderStatus } from "../../../src/shared/sales/domain/enums/sales-order-status.enum";
import {
  ACTOR_USER_UUID,
  buildCustomer,
  buildInvoice,
  buildInvoiceLine,
  buildSalesOrder,
  buildSalesOrderLine,
  createFakeAuthorizationPermissionCheckContract,
  createPriceListLineDeps,
} from "../../../src/shared/sales/business/test-support/fixtures";

const TENANT_ID = 1n;
const AR_ACCOUNT = "00000000-0000-0000-0000-00000000aa01";
const REV_ACCOUNT = "00000000-0000-0000-0000-00000000aa02";
const TAX_ACCOUNT = "00000000-0000-0000-0000-00000000aa03";
const ALL_KEYS = Object.values(INVOICE_PERMISSIONS) as InvoicePermissionKey[];

const ORDER = buildSalesOrder({
  status: SalesOrderStatus.Delivered,
  lines: [buildSalesOrderLine({ id: 70n, quantityOrdered: "600.000000", quantityDelivered: "600.000000", quantityInvoiced: "0.000000", unitPrice: "0.0600" })],
});
const INVOICE = buildInvoice({
  subtotalAmount: "36.0000",
  taxAmount: "6.4800",
  totalAmount: "42.4800",
  lines: [buildInvoiceLine({ salesOrderLineId: 70n, quantity: "600.000000" })],
});

function buildDeps(grantedKeys?: readonly string[]): SalesDependencies {
  const base = createPriceListLineDeps();
  (base.repository.findSalesOrderByUuid as jest.Mock).mockResolvedValue(ORDER);
  (base.repository.findSalesOrderById as jest.Mock).mockResolvedValue(ORDER);
  (base.repository.listCustomersByCompany as jest.Mock).mockResolvedValue([buildCustomer({ id: 1n, creditLimit: "50000.0000", paymentTerms: "Net-30" })]);
  (base.repository.findInvoiceByNumber as jest.Mock).mockResolvedValue(null);
  (base.repository.createInvoice as jest.Mock).mockResolvedValue(INVOICE);
  (base.repository.findInvoiceByUuid as jest.Mock).mockResolvedValue(INVOICE);
  (base.repository.listInvoicesByCompany as jest.Mock).mockResolvedValue([INVOICE]);
  (base.repository.updateInvoice as jest.Mock).mockImplementation(async (_t, _u, props) =>
    buildInvoice({ ...(props.status ? { status: props.status } : {}), journalEntryUuid: props.journalEntryUuid ?? null }),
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
  app.use("/api/v1/invoices", createInvoiceRouter(deps));
  return app;
}

describe("Invoice routes (Ch.50, ADR-013)", () => {
  it("POST /api/v1/invoices creates a Draft Invoice (201) without internal IDs", async () => {
    const deps = buildDeps([INVOICE_PERMISSIONS.create]);
    const res = await request(buildApp(deps))
      .post("/api/v1/invoices")
      .send({
        salesOrderUuid: ORDER.uuid,
        invoiceNumber: "INV-2027-001",
        postingDate: "2027-02-01",
        lines: [{ salesOrderLineUuid: ORDER.lines[0]!.uuid, quantity: "600", taxRate: "18" }],
      });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe(InvoiceStatus.Draft);
    expect(res.body.data.id).toBeUndefined();
    expect(res.body.data.customerId).toBeUndefined();
    expect(res.body.data.salesOrderId).toBeUndefined();
  });

  it("fast-fails with 403 AUTHZ_PERMISSION_DENIED when permission is missing", async () => {
    const deps = buildDeps([]);
    const res = await request(buildApp(deps)).get("/api/v1/invoices").query({ companyUuid: ORDER.companyUuid });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("AUTHZ_PERMISSION_DENIED");
    expect(deps.repository.listInvoicesByCompany).not.toHaveBeenCalled();
  });

  it("POST /api/v1/invoices/:invoiceUuid/post posts Journal Entry and marks Invoice POSTED", async () => {
    const deps = buildDeps(ALL_KEYS);
    const res = await request(buildApp(deps))
      .post(`/api/v1/invoices/${INVOICE.uuid}/post`)
      .send({ receivableAccountUuid: AR_ACCOUNT, revenueAccountUuid: REV_ACCOUNT, taxPayableAccountUuid: TAX_ACCOUNT });

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe(InvoiceStatus.Posted);
    expect(res.body.data.journalEntryUuid).toBe("00000000-0000-0000-0000-000000000aaa");
    expect(deps.accountingJournalPosting.createAndPostJournalEntry).toHaveBeenCalled();
  });
});
