import express, { NextFunction, Request, Response } from "express";
import request from "supertest";
import { createBankAccountRouter } from "../../../src/shared/banking";
import { BANK_ACCOUNT_PERMISSIONS, BankAccountPermissionKey } from "../../../src/shared/banking/business/bank-account-authorization";
import { BankingDependencies } from "../../../src/shared/banking/business/banking.composition";
import { BankAccountStatus } from "../../../src/shared/banking/domain/enums/bank-account-status.enum";
import { BankAccountType } from "../../../src/shared/banking/domain/enums/bank-account-type.enum";
import { ACTOR_USER_UUID, buildBankAccount, createBankingDeps } from "../../../src/shared/banking/business/test-support/fixtures";

const TENANT_ID = 1n;
const ALL_KEYS = Object.values(BANK_ACCOUNT_PERMISSIONS) as BankAccountPermissionKey[];
const BA = buildBankAccount();

function buildApp(deps: BankingDependencies) {
  const app = express();
  app.use(express.json());
  app.use((req: Request, _res: Response, next: NextFunction) => {
    req.user = { userUuid: ACTOR_USER_UUID, tenantId: TENANT_ID, tokenId: "tok-1" };
    req.tenantId = TENANT_ID;
    next();
  });
  app.use("/api/v1/bank-accounts", createBankAccountRouter(deps));
  return app;
}

describe("Bank Account routes (Ch.61, ADR-024)", () => {
  it("POST /api/v1/bank-accounts creates an Active Bank Account (201) with masked number (BNK-003) and no internal IDs (PK-003)", async () => {
    const deps = createBankingDeps([BANK_ACCOUNT_PERMISSIONS.create]);
    deps.repository.findBankAccountByGlAccountUuid.mockResolvedValue(null);
    deps.repository.findBankAccountByName.mockResolvedValue(null);
    deps.repository.createBankAccount.mockResolvedValue(BA);

    const res = await request(buildApp(deps))
      .post("/api/v1/bank-accounts")
      .send({
        companyUuid: BA.companyUuid,
        accountUuid: BA.accountUuid,
        currencyUuid: BA.currencyUuid,
        accountName: BA.accountName,
        bankName: BA.bankName,
        accountType: BankAccountType.Checking,
        accountNumber: BA.accountNumber,
      });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe(BankAccountStatus.Active);
    expect(res.body.data.accountNumberMasked).toBe("****9012");
    expect(res.body.data.accountNumber).toBeUndefined();
    expect(res.body.data.id).toBeUndefined();
    expect(res.body.data.tenantId).toBeUndefined();
  });

  it("POST .../deactivate rejects non-zero balance (409 BNK_BANK_ACCOUNT_NON_ZERO_BALANCE) and succeeds at zero", async () => {
    const deps = createBankingDeps(ALL_KEYS);
    deps.repository.findBankAccountByUuid.mockResolvedValue(BA);
    deps.accountingValidation.getAccountFacts.mockResolvedValue({
      companyMatches: true,
      accountType: "ASSET",
      status: "ACTIVE",
      isPostingAccount: true,
      currentBalance: "50.0000",
    });

    const blocked = await request(buildApp(deps)).post(`/api/v1/bank-accounts/${BA.uuid}/deactivate`);
    expect(blocked.status).toBe(409);
    expect(blocked.body.error.code).toBe("BNK_BANK_ACCOUNT_NON_ZERO_BALANCE");

    deps.accountingValidation.getAccountFacts.mockResolvedValue({
      companyMatches: true,
      accountType: "ASSET",
      status: "ACTIVE",
      isPostingAccount: true,
      currentBalance: "0.0000",
    });
    deps.repository.updateBankAccount.mockResolvedValue(
      buildBankAccount({ ...BA, status: BankAccountStatus.Inactive, deactivatedAt: deps.clock.now() }),
    );
    const ok = await request(buildApp(deps)).post(`/api/v1/bank-accounts/${BA.uuid}/deactivate`);
    expect(ok.status).toBe(200);
    expect(ok.body.data.status).toBe(BankAccountStatus.Inactive);
  });

  it("fast-fails with 403 AUTHZ_PERMISSION_DENIED when permission is missing", async () => {
    const deps = createBankingDeps([]);
    const res = await request(buildApp(deps)).get("/api/v1/bank-accounts").query({ companyUuid: BA.companyUuid });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("AUTHZ_PERMISSION_DENIED");
    expect(deps.repository.listBankAccountsByCompany).not.toHaveBeenCalled();
  });
});
