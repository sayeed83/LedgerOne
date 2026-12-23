import express, { NextFunction, Request, Response } from "express";
import request from "supertest";
import { createCreditNoteRouter } from "../../../src/shared/sales";
import { CREDIT_NOTE_PERMISSIONS, CreditNotePermissionKey } from "../../../src/shared/sales/business/credit-note-authorization";
import { SalesDependencies } from "../../../src/shared/sales/business/sales.composition";
import { CreditNoteReason } from "../../../src/shared/sales/domain/enums/credit-note-reason.enum";
import { CreditNoteStatus } from "../../../src/shared/sales/domain/enums/credit-note-status.enum";
import { InvoiceStatus } from "../../../src/shared/sales/domain/enums/invoice-status.enum";
import {
  ACTOR_USER_UUID,
  buildCreditNote,
  buildInvoice,
  buildInvoiceLine,
  createFakeAuthorizationPermissionCheckContract,
  createPriceListLineDeps,
} from "../../../src/shared/sales/business/test-support/fixtures";

const TENANT_ID = 1n;
const AR_ACCOUNT = "00000000-0000-0000-0000-00000000aa01";
const REV_ACCOUNT = "00000000-0000-0000-0000-00000000aa02";
const TAX_ACCOUNT = "00000000-0000-0000-0000-00000000aa03";
const ALL_KEYS = Object.values(CREDIT_NOTE_PERMISSIONS) as CreditNotePermissionKey[];

const INVOICE_LINE = buildInvoiceLine({ quantity: "600.000000", unitPrice: "0.0600", taxRate: "18.0000" });
const INVOICE = buildInvoice({
  status: InvoiceStatus.Posted,
  subtotalAmount: "36.0000",
  taxAmount: "6.4800",
  totalAmount: "42.4800",
  paidAmount: "0.0000",
  creditedAmount: "0.0000",
  lines: [INVOICE_LINE],
});
const CREDIT_NOTE = buildCreditNote({
  subtotalAmount: "3.0000",
  taxAmount: "0.5400",
  totalAmount: "3.5400",
  status: CreditNoteStatus.Draft,
});

function buildDeps(grantedKeys?: readonly string[], statusOverride?: CreditNoteStatus): SalesDependencies {
  const base = createPriceListLineDeps();
  const note = statusOverride ? buildCreditNote({ ...CREDIT_NOTE, status: statusOverride }) : CREDIT_NOTE;
  (base.repository.findInvoiceByUuid as jest.Mock).mockResolvedValue(INVOICE);
  (base.repository.findInvoiceById as jest.Mock).mockResolvedValue(INVOICE);
  (base.repository.findCreditNoteByNumber as jest.Mock).mockResolvedValue(null);
  (base.repository.createCreditNote as jest.Mock).mockResolvedValue(note);
  (base.repository.findCreditNoteByUuid as jest.Mock).mockResolvedValue(note);
  (base.repository.listCreditNotesByCompany as jest.Mock).mockResolvedValue([note]);
  (base.repository.updateCreditNote as jest.Mock).mockImplementation(async (_t, _u, props) =>
    buildCreditNote({
      ...note,
      ...(props.status ? { status: props.status } : {}),
      ...(props.journalEntryUuid !== undefined ? { journalEntryUuid: props.journalEntryUuid } : {}),
      ...(props.appliedAt !== undefined ? { appliedAt: props.appliedAt } : {}),
    }),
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
  app.use("/api/v1/credit-notes", createCreditNoteRouter(deps));
  return app;
}

describe("Credit Note routes (Ch.51, ADR-014)", () => {
  it("POST /api/v1/credit-notes creates a Draft Credit Note (201) without internal IDs", async () => {
    const deps = buildDeps([CREDIT_NOTE_PERMISSIONS.create]);
    const res = await request(buildApp(deps))
      .post("/api/v1/credit-notes")
      .send({
        invoiceUuid: INVOICE.uuid,
        creditNoteNumber: "CRN-2027-001",
        postingDate: "2027-02-21",
        reason: CreditNoteReason.SalesReturn,
        lines: [{ invoiceLineUuid: INVOICE_LINE.uuid, quantity: "50" }],
      });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe(CreditNoteStatus.Draft);
    expect(res.body.data.totalAmount).toBe("3.5400");
    expect(res.body.data.id).toBeUndefined();
    expect(res.body.data.customerId).toBeUndefined();
    expect(res.body.data.invoiceId).toBeUndefined();
  });

  it("fast-fails with 403 AUTHZ_PERMISSION_DENIED when permission is missing", async () => {
    const deps = buildDeps([]);
    const res = await request(buildApp(deps)).get("/api/v1/credit-notes").query({ companyUuid: INVOICE.companyUuid });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("AUTHZ_PERMISSION_DENIED");
    expect(deps.repository.listCreditNotesByCompany).not.toHaveBeenCalled();
  });

  it("POST /api/v1/credit-notes/:creditNoteUuid/post posts reversing Journal Entry", async () => {
    const deps = buildDeps(ALL_KEYS, CreditNoteStatus.Draft);
    const res = await request(buildApp(deps))
      .post(`/api/v1/credit-notes/${CREDIT_NOTE.uuid}/post`)
      .send({ receivableAccountUuid: AR_ACCOUNT, revenueAccountUuid: REV_ACCOUNT, taxPayableAccountUuid: TAX_ACCOUNT });

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe(CreditNoteStatus.Posted);
    expect(res.body.data.journalEntryUuid).toBe("00000000-0000-0000-0000-000000000aaa");
    expect(deps.accountingJournalPosting.createAndPostJournalEntry).toHaveBeenCalled();
  });

  it("POST /api/v1/credit-notes/:creditNoteUuid/apply applies Posted Credit Note to Invoice", async () => {
    const deps = buildDeps(ALL_KEYS, CreditNoteStatus.Posted);
    const res = await request(buildApp(deps)).post(`/api/v1/credit-notes/${CREDIT_NOTE.uuid}/apply`);

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe(CreditNoteStatus.Applied);
    expect(deps.repository.updateInvoice).toHaveBeenCalledWith(
      TENANT_ID,
      INVOICE.uuid,
      expect.objectContaining({ creditedAmount: "3.5400", status: InvoiceStatus.PartiallyPaid }),
      "fake-tx",
    );
  });
});
