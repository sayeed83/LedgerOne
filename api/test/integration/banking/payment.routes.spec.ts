import express, { NextFunction, Request, Response } from "express";
import request from "supertest";
import { createPaymentRouter } from "../../../src/shared/banking";
import { PAYMENT_PERMISSIONS, PaymentPermissionKey } from "../../../src/shared/banking/business/payment-authorization";
import { BankingDependencies } from "../../../src/shared/banking/business/banking.composition";
import { PaymentRecipientType } from "../../../src/shared/banking/domain/enums/payment-recipient-type.enum";
import { PaymentStatus } from "../../../src/shared/banking/domain/enums/payment-status.enum";
import { ReceiptPaymentMethod } from "../../../src/shared/banking/domain/enums/receipt-payment-method.enum";
import {
  ACTOR_USER_UUID,
  APPROVER_USER_UUID,
  buildBankAccount,
  buildPayment,
  createBankingDeps,
} from "../../../src/shared/banking/business/test-support/fixtures";

const TENANT_ID = 1n;
const ALL_KEYS = Object.values(PAYMENT_PERMISSIONS) as PaymentPermissionKey[];
const BA = buildBankAccount();
const PAY = buildPayment();

function buildApp(deps: BankingDependencies, userUuid: string = ACTOR_USER_UUID) {
  const app = express();
  app.use(express.json());
  app.use((req: Request, _res: Response, next: NextFunction) => {
    req.user = { userUuid, tenantId: TENANT_ID, tokenId: "tok-1" };
    req.tenantId = TENANT_ID;
    next();
  });
  app.use("/api/v1/payments", createPaymentRouter(deps));
  return app;
}

describe("Payment routes (Ch.63, ADR-026)", () => {
  it("POST /api/v1/payments creates a Draft Payment (201) without internal IDs (PK-003)", async () => {
    const deps = createBankingDeps([PAYMENT_PERMISSIONS.create]);
    deps.repository.findBankAccountByUuid.mockResolvedValue(BA);
    deps.repository.findPaymentByNumber.mockResolvedValue(null);
    deps.accountingValidation.getAccountFacts.mockResolvedValue({
      companyMatches: true,
      accountType: "ASSET",
      status: "ACTIVE",
      isPostingAccount: true,
      currentBalance: "500.0000",
    });
    deps.repository.createPayment.mockResolvedValue(PAY);

    const res = await request(buildApp(deps))
      .post("/api/v1/payments")
      .send({
        bankAccountUuid: BA.uuid,
        paymentNumber: PAY.paymentNumber,
        paymentDate: "2027-03-12",
        recipientType: PaymentRecipientType.Vendor,
        vendorUuid: PAY.vendorUuid,
        counterAccountUuid: PAY.counterAccountUuid,
        paymentMethod: ReceiptPaymentMethod.BankTransfer,
        amount: "29.50",
        allocations: [{ purchaseInvoiceUuid: "00000000-0000-0000-0000-000000002410", allocatedAmount: "29.50" }],
      });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe(PaymentStatus.Draft);
    expect(res.body.data.id).toBeUndefined();
    expect(res.body.data.bankAccountId).toBeUndefined();
  });

  it("blocks self-approval with 403 BNK_PAYMENT_SELF_APPROVAL and lets another user approve", async () => {
    const deps = createBankingDeps(ALL_KEYS);
    deps.repository.findPaymentByUuid.mockResolvedValue(
      buildPayment({ status: PaymentStatus.PendingApproval, initiatorUserUuid: ACTOR_USER_UUID }),
    );

    const selfAttempt = await request(buildApp(deps, ACTOR_USER_UUID)).post(`/api/v1/payments/${PAY.uuid}/approve`);
    expect(selfAttempt.status).toBe(403);
    expect(selfAttempt.body.error.code).toBe("BNK_PAYMENT_SELF_APPROVAL");

    deps.repository.updatePayment.mockResolvedValue(
      buildPayment({ status: PaymentStatus.Approved, approverUserUuid: APPROVER_USER_UUID }),
    );
    const otherAttempt = await request(buildApp(deps, APPROVER_USER_UUID)).post(`/api/v1/payments/${PAY.uuid}/approve`);
    expect(otherAttempt.status).toBe(200);
    expect(otherAttempt.body.data.status).toBe(PaymentStatus.Approved);
  });

  it("fast-fails with 403 AUTHZ_PERMISSION_DENIED when permission is missing", async () => {
    const deps = createBankingDeps([]);
    const res = await request(buildApp(deps)).get("/api/v1/payments").query({ companyUuid: BA.companyUuid });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("AUTHZ_PERMISSION_DENIED");
    expect(deps.repository.listPaymentsByCompany).not.toHaveBeenCalled();
  });
});
