import express, { NextFunction, Request, Response } from "express";
import request from "supertest";
import { createSalesReturnRouter } from "../../../src/shared/sales";
import { SALES_RETURN_PERMISSIONS, SalesReturnPermissionKey } from "../../../src/shared/sales/business/sales-return-authorization";
import { SalesDependencies } from "../../../src/shared/sales/business/sales.composition";
import { InvoiceStatus } from "../../../src/shared/sales/domain/enums/invoice-status.enum";
import { SalesReturnStatus } from "../../../src/shared/sales/domain/enums/sales-return-status.enum";
import {
  ACTOR_USER_UUID,
  buildCreditNote,
  buildInvoice,
  buildInvoiceLine,
  buildSalesReturn,
  buildSalesReturnLine,
  createFakeAuthorizationPermissionCheckContract,
  createPriceListLineDeps,
} from "../../../src/shared/sales/business/test-support/fixtures";

const TENANT_ID = 1n;
const WAREHOUSE_UUID = "00000000-0000-0000-0000-000000000600";
const ALL_KEYS = Object.values(SALES_RETURN_PERMISSIONS) as SalesReturnPermissionKey[];

const INVOICE_LINE = buildInvoiceLine({ id: 110n, quantity: "600.000000", unitPrice: "0.0600", taxRate: "18.0000" });
const INVOICE = buildInvoice({
  status: InvoiceStatus.Posted,
  subtotalAmount: "36.0000",
  taxAmount: "6.4800",
  totalAmount: "42.4800",
  paidAmount: "0.0000",
  creditedAmount: "0.0000",
  lines: [INVOICE_LINE],
});
const RETURN_LINE = buildSalesReturnLine({ invoiceLineId: 110n, quantityReturned: "50.000000", quantityResalable: "35.000000", quantityDamaged: "15.000000" });
const RETURN = buildSalesReturn({ lines: [RETURN_LINE] });

function buildDeps(grantedKeys?: readonly string[], statusOverride?: SalesReturnStatus): SalesDependencies {
  const base = createPriceListLineDeps();
  const ret = statusOverride ? buildSalesReturn({ ...RETURN, status: statusOverride }) : RETURN;
  (base.repository.findInvoiceByUuid as jest.Mock).mockResolvedValue(INVOICE);
  (base.repository.findInvoiceById as jest.Mock).mockResolvedValue(INVOICE);
  (base.repository.findSalesReturnByNumber as jest.Mock).mockResolvedValue(null);
  (base.repository.listSalesReturnsByInvoice as jest.Mock).mockResolvedValue([]);
  (base.repository.createSalesReturn as jest.Mock).mockResolvedValue(ret);
  (base.repository.findSalesReturnByUuid as jest.Mock).mockResolvedValue(ret);
  (base.repository.listSalesReturnsByCompany as jest.Mock).mockResolvedValue([ret]);
  (base.repository.createCreditNote as jest.Mock).mockResolvedValue(buildCreditNote({ uuid: "00000000-0000-0000-0000-000000009999" }));
  (base.repository.updateSalesReturn as jest.Mock).mockImplementation(async (_t, _u, props) =>
    buildSalesReturn({ ...ret, ...(props.status ? { status: props.status } : {}), ...(props.creditNoteUuid ? { creditNoteUuid: props.creditNoteUuid } : {}) }),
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
  app.use("/api/v1/sales-returns", createSalesReturnRouter(deps));
  return app;
}

describe("Sales Return routes (Ch.52, ADR-015)", () => {
  it("POST /api/v1/sales-returns creates a REQUESTED Sales Return (201) without internal IDs", async () => {
    const deps = buildDeps([SALES_RETURN_PERMISSIONS.create]);
    const res = await request(buildApp(deps))
      .post("/api/v1/sales-returns")
      .send({
        invoiceUuid: INVOICE.uuid,
        warehouseUuid: WAREHOUSE_UUID,
        returnNumber: "RMA-2027-001",
        returnDate: "2027-02-22",
        lines: [{ invoiceLineUuid: INVOICE_LINE.uuid, quantityReturned: "50" }],
      });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe(SalesReturnStatus.Requested);
    expect(res.body.data.id).toBeUndefined();
    expect(res.body.data.customerId).toBeUndefined();
    expect(res.body.data.invoiceId).toBeUndefined();
  });

  it("fast-fails with 403 AUTHZ_PERMISSION_DENIED when permission is missing", async () => {
    const deps = buildDeps([]);
    const res = await request(buildApp(deps)).get("/api/v1/sales-returns").query({ companyUuid: INVOICE.companyUuid });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("AUTHZ_PERMISSION_DENIED");
    expect(deps.repository.listSalesReturnsByCompany).not.toHaveBeenCalled();
  });

  it("completes an Inspected Sales Return: restocks resalable goods and creates Credit Note", async () => {
    const deps = buildDeps(ALL_KEYS, SalesReturnStatus.Inspected);
    const res = await request(buildApp(deps))
      .post(`/api/v1/sales-returns/${RETURN.uuid}/complete`)
      .send({ creditNoteNumber: "CRN-RET-001" });

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe(SalesReturnStatus.Completed);
    expect(res.body.data.creditNoteUuid).toBe("00000000-0000-0000-0000-000000009999");
    expect(deps.inventoryStockReservation.receiveReturnedStock).toHaveBeenCalled();
  });
});
