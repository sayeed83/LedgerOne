import express, { NextFunction, Request, Response } from "express";
import request from "supertest";
import { createReceiptRouter } from "../../../src/shared/banking";
import { RECEIPT_PERMISSIONS, ReceiptPermissionKey } from "../../../src/shared/banking/business/receipt-authorization";
import { BankingDependencies } from "../../../src/shared/banking/business/banking.composition";
import { ReceiptPaymentMethod } from "../../../src/shared/banking/domain/enums/receipt-payment-method.enum";
import { ReceiptSourceType } from "../../../src/shared/banking/domain/enums/receipt-source-type.enum";
import { ReceiptStatus } from "../../../src/shared/banking/domain/enums/receipt-status.enum";
import { ACTOR_USER_UUID, buildBankAccount, buildReceipt, createBankingDeps } from "../../../src/shared/banking/business/test-support/fixtures";

const TENANT_ID = 1n;
const ALL_KEYS = Object.values(RECEIPT_PERMISSIONS) as ReceiptPermissionKey[];
const BA = buildBankAccount();
const RCP = buildReceipt();

function buildApp(deps: BankingDependencies) {
  const app = express();
  app.use(express.json());
  app.use((req: Request, _res: Response, next: NextFunction) => {
    req.user = { userUuid: ACTOR_USER_UUID, tenantId: TENANT_ID, tokenId: "tok-1" };
    req.tenantId = TENANT_ID;
    next();
  });
  app.use("/api/v1/receipts", createReceiptRouter(deps));
  return app;
}

describe("Receipt routes (Ch.62, ADR-025)", () => {
  it("POST /api/v1/receipts creates a Draft Receipt (201) without internal IDs (PK-003)", async () => {
    const deps = createBankingDeps([RECEIPT_PERMISSIONS.create]);
    deps.repository.findBankAccountByUuid.mockResolvedValue(BA);
    deps.repository.findReceiptByNumber.mockResolvedValue(null);
    deps.repository.createReceipt.mockResolvedValue(RCP);

    const res = await request(buildApp(deps))
      .post("/api/v1/receipts")
      .send({
        bankAccountUuid: BA.uuid,
        receiptNumber: RCP.receiptNumber,
        receiptDate: "2027-03-11",
        sourceType: ReceiptSourceType.Customer,
        customerUuid: RCP.customerUuid,
        counterAccountUuid: RCP.counterAccountUuid,
        paymentMethod: ReceiptPaymentMethod.BankTransfer,
        amount: "42.48",
        allocations: [{ invoiceUuid: "00000000-0000-0000-0000-000000001100", allocatedAmount: "42.48" }],
      });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe(ReceiptStatus.Draft);
    expect(res.body.data.id).toBeUndefined();
    expect(res.body.data.bankAccountId).toBeUndefined();
  });

  it("POST .../post posts the Receipt and generates a Journal Entry (RCP-003)", async () => {
    const deps = createBankingDeps(ALL_KEYS);
    deps.repository.findReceiptByUuid.mockResolvedValue(RCP);
    deps.repository.findBankAccountById.mockResolvedValue(BA);
    deps.repository.updateReceipt.mockImplementation(async (_t, _u, props) =>
      buildReceipt({ ...RCP, status: props.status, journalEntryUuid: props.journalEntryUuid, postedAt: props.postedAt }),
    );

    const res = await request(buildApp(deps)).post(`/api/v1/receipts/${RCP.uuid}/post`);
    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe(ReceiptStatus.Posted);
    expect(res.body.data.journalEntryUuid).toBe("00000000-0000-0000-0000-000000003199");
  });

  it("fast-fails with 403 AUTHZ_PERMISSION_DENIED when permission is missing", async () => {
    const deps = createBankingDeps([]);
    const res = await request(buildApp(deps)).get("/api/v1/receipts").query({ companyUuid: BA.companyUuid });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("AUTHZ_PERMISSION_DENIED");
    expect(deps.repository.listReceiptsByCompany).not.toHaveBeenCalled();
  });
});
