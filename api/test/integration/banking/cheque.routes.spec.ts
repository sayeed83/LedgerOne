import express, { NextFunction, Request, Response } from "express";
import request from "supertest";
import { createChequeRouter } from "../../../src/shared/banking";
import { CHEQUE_PERMISSIONS, ChequePermissionKey } from "../../../src/shared/banking/business/cheque-authorization";
import { BankingDependencies } from "../../../src/shared/banking/business/banking.composition";
import { ChequeStatus } from "../../../src/shared/banking/domain/enums/cheque-status.enum";
import { ReceiptStatus } from "../../../src/shared/banking/domain/enums/receipt-status.enum";
import {
  ACTOR_USER_UUID,
  buildBankAccount,
  buildCheque,
  buildReceipt,
  createBankingDeps,
} from "../../../src/shared/banking/business/test-support/fixtures";

const TENANT_ID = 1n;
const ALL_KEYS = Object.values(CHEQUE_PERMISSIONS) as ChequePermissionKey[];
const BA = buildBankAccount();
const RCP = buildReceipt({ status: ReceiptStatus.Posted });
const CHQ = buildCheque();

function buildApp(deps: BankingDependencies) {
  const app = express();
  app.use(express.json());
  app.use((req: Request, _res: Response, next: NextFunction) => {
    req.user = { userUuid: ACTOR_USER_UUID, tenantId: TENANT_ID, tokenId: "tok-1" };
    req.tenantId = TENANT_ID;
    next();
  });
  app.use("/api/v1/cheques", createChequeRouter(deps));
  return app;
}

describe("Cheque routes (Ch.65, ADR-028)", () => {
  it("POST /api/v1/cheques registers a Cheque (201) without internal IDs (PK-003)", async () => {
    const deps = createBankingDeps([CHEQUE_PERMISSIONS.create]);
    deps.repository.findReceiptByUuid.mockResolvedValue(RCP);
    deps.repository.findChequeByReceiptId.mockResolvedValue(null);
    deps.repository.findBankAccountById.mockResolvedValue(BA);
    deps.repository.findChequeByNumber.mockResolvedValue(null);
    deps.repository.createCheque.mockResolvedValue(CHQ);

    const res = await request(buildApp(deps))
      .post("/api/v1/cheques")
      .send({
        receiptUuid: RCP.uuid,
        chequeNumber: "CHQ-000101",
        issueDate: "2027-03-11",
      });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe(ChequeStatus.Issued);
    expect(res.body.data.id).toBeUndefined();
    expect(res.body.data.bankAccountId).toBeUndefined();
    expect(res.body.data.receiptId).toBeUndefined();
  });

  it("POST .../bounce posts a reversing Journal Entry and updates status (CHQ-002)", async () => {
    const deps = createBankingDeps(ALL_KEYS);
    deps.repository.findChequeByUuid.mockResolvedValue(CHQ);
    deps.repository.findBankAccountById.mockResolvedValue(BA);
    deps.repository.findReceiptById.mockResolvedValue(RCP);
    deps.repository.updateCheque.mockResolvedValue(
      buildCheque({ status: ChequeStatus.Bounced, reversalJournalEntryUuid: "00000000-0000-0000-0000-000000003199" }),
    );

    const res = await request(buildApp(deps))
      .post(`/api/v1/cheques/${CHQ.uuid}/bounce`)
      .send({ reason: "NSF" });

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe(ChequeStatus.Bounced);
    expect(res.body.data.reversalJournalEntryUuid).toBe("00000000-0000-0000-0000-000000003199");
  });

  it("fast-fails with 403 AUTHZ_PERMISSION_DENIED when permission is missing", async () => {
    const deps = createBankingDeps([]);
    const res = await request(buildApp(deps)).get("/api/v1/cheques").query({ companyUuid: BA.companyUuid });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("AUTHZ_PERMISSION_DENIED");
    expect(deps.repository.listChequesByCompany).not.toHaveBeenCalled();
  });
});
