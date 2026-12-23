import express, { NextFunction, Request, Response } from "express";
import request from "supertest";
import { createDebitNoteRouter } from "../../../src/shared/purchase";
import { DEBIT_NOTE_PERMISSIONS, DebitNotePermissionKey } from "../../../src/shared/purchase/business/debit-note-authorization";
import { PurchaseDependencies } from "../../../src/shared/purchase/business/purchase.composition";
import { DebitNoteReason } from "../../../src/shared/purchase/domain/enums/debit-note-reason.enum";
import { DebitNoteStatus } from "../../../src/shared/purchase/domain/enums/debit-note-status.enum";
import { PurchaseInvoiceStatus } from "../../../src/shared/purchase/domain/enums/purchase-invoice-status.enum";
import {
  ACTOR_USER_UUID,
  buildDebitNote,
  buildPurchaseInvoice,
  buildPurchaseInvoiceLine,
  createPurchaseDeps,
} from "../../../src/shared/purchase/business/test-support/fixtures";

const TENANT_ID = 1n;
const ALL_KEYS = Object.values(DEBIT_NOTE_PERMISSIONS) as DebitNotePermissionKey[];
const INV_LINE = buildPurchaseInvoiceLine();
const INV = buildPurchaseInvoice({ status: PurchaseInvoiceStatus.Posted, lines: [INV_LINE] });
const DN = buildDebitNote();

function buildApp(deps: PurchaseDependencies) {
  const app = express();
  app.use(express.json());
  app.use((req: Request, _res: Response, next: NextFunction) => {
    req.user = { userUuid: ACTOR_USER_UUID, tenantId: TENANT_ID, tokenId: "tok-1" };
    req.tenantId = TENANT_ID;
    next();
  });
  app.use("/api/v1/debit-notes", createDebitNoteRouter(deps));
  return app;
}

describe("Debit Note routes (Ch.59, ADR-022)", () => {
  it("POST /api/v1/debit-notes creates a Draft Debit Note (201) without internal IDs (PK-003)", async () => {
    const deps = createPurchaseDeps([DEBIT_NOTE_PERMISSIONS.create]);
    deps.repository.findPurchaseInvoiceByUuid.mockResolvedValue(INV);
    deps.repository.findDebitNoteByNumber.mockResolvedValue(null);
    deps.repository.createDebitNote.mockResolvedValue(DN);

    const res = await request(buildApp(deps))
      .post("/api/v1/debit-notes")
      .send({
        purchaseInvoiceUuid: INV.uuid,
        debitNoteNumber: "DBN-2027-001",
        postingDate: "2027-03-08",
        reason: DebitNoteReason.ShortageClaim,
        lines: [{ purchaseInvoiceLineUuid: INV_LINE.uuid, quantity: "50" }],
      });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe(DebitNoteStatus.Draft);
    expect(res.body.data.totalAmount).toBe("2.9500");
    expect(res.body.data.id).toBeUndefined();
    expect(res.body.data.vendorId).toBeUndefined();
    expect(res.body.data.purchaseInvoiceId).toBeUndefined();
  });

  it("POST .../post and .../apply transition DRAFT -> POSTED -> APPLIED", async () => {
    const deps = createPurchaseDeps(ALL_KEYS);
    deps.repository.findDebitNoteByUuid.mockResolvedValue(DN);
    deps.repository.findPurchaseInvoiceById.mockResolvedValue(INV);
    deps.repository.updateDebitNote.mockImplementation(async (_t, _u, props) =>
      buildDebitNote({ ...DN, status: props.status, journalEntryUuid: props.journalEntryUuid, appliedAt: props.appliedAt }),
    );
    deps.repository.updatePurchaseInvoice.mockResolvedValue(
      buildPurchaseInvoice({ ...INV, debitedAmount: "2.9500", status: PurchaseInvoiceStatus.PartiallyPaid }),
    );

    const posted = await request(buildApp(deps))
      .post(`/api/v1/debit-notes/${DN.uuid}/post`)
      .send({
        payableAccountUuid: "00000000-0000-0000-0000-00000000aa02",
        inventoryOrExpenseAccountUuid: "00000000-0000-0000-0000-00000000aa01",
        taxInputAccountUuid: "00000000-0000-0000-0000-00000000aa03",
      });
    expect(posted.status).toBe(200);
    expect(posted.body.data.status).toBe(DebitNoteStatus.Posted);

    deps.repository.findDebitNoteByUuid.mockResolvedValue(buildDebitNote({ status: DebitNoteStatus.Posted }));
    const applied = await request(buildApp(deps)).post(`/api/v1/debit-notes/${DN.uuid}/apply`);
    expect(applied.status).toBe(200);
    expect(applied.body.data.status).toBe(DebitNoteStatus.Applied);
    expect(deps.repository.updatePurchaseInvoice).toHaveBeenCalled();
  });

  it("fast-fails with 403 AUTHZ_PERMISSION_DENIED when permission is missing", async () => {
    const deps = createPurchaseDeps([]);
    const res = await request(buildApp(deps)).get("/api/v1/debit-notes").query({ companyUuid: INV.companyUuid });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("AUTHZ_PERMISSION_DENIED");
    expect(deps.repository.listDebitNotesByCompany).not.toHaveBeenCalled();
  });
});
