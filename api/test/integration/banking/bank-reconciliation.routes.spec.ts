import express, { NextFunction, Request, Response } from "express";
import request from "supertest";
import { createBankReconciliationRouter } from "../../../src/shared/banking";
import {
  RECONCILIATION_PERMISSIONS,
  ReconciliationPermissionKey,
} from "../../../src/shared/banking/business/bank-reconciliation-authorization";
import { BankingDependencies } from "../../../src/shared/banking/business/banking.composition";
import { BankReconciliationLineType } from "../../../src/shared/banking/domain/enums/bank-reconciliation-line-type.enum";
import { BankReconciliationStatus } from "../../../src/shared/banking/domain/enums/bank-reconciliation-status.enum";
import {
  ACTOR_USER_UUID,
  APPROVER_USER_UUID,
  buildBankAccount,
  buildReconciliation,
  buildReconciliationLine,
  createBankingDeps,
} from "../../../src/shared/banking/business/test-support/fixtures";

const TENANT_ID = 1n;
const ALL_KEYS = Object.values(RECONCILIATION_PERMISSIONS) as ReconciliationPermissionKey[];
const BA = buildBankAccount();
const REC = buildReconciliation();

function buildApp(deps: BankingDependencies, userUuid: string = ACTOR_USER_UUID) {
  const app = express();
  app.use(express.json());
  app.use((req: Request, _res: Response, next: NextFunction) => {
    req.user = { userUuid, tenantId: TENANT_ID, tokenId: "tok-1" };
    req.tenantId = TENANT_ID;
    next();
  });
  app.use("/api/v1/bank-reconciliations", createBankReconciliationRouter(deps));
  return app;
}

describe("Bank Reconciliation routes (Ch.64, ADR-027)", () => {
  it("POST /api/v1/bank-reconciliations starts a reconciliation (201) without internal IDs (PK-003)", async () => {
    const deps = createBankingDeps([RECONCILIATION_PERMISSIONS.create]);
    deps.repository.findBankAccountByUuid.mockResolvedValue(BA);
    deps.accountingValidation.getAccountFacts.mockResolvedValue({
      companyMatches: true,
      accountType: "ASSET",
      status: "ACTIVE",
      isPostingAccount: true,
      currentBalance: "50000.0000",
    });
    deps.repository.createReconciliation.mockResolvedValue(REC);

    const res = await request(buildApp(deps))
      .post("/api/v1/bank-reconciliations")
      .send({
        bankAccountUuid: BA.uuid,
        statementDate: "2027-03-31",
        statementEndingBalance: "49850.00",
      });

    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe(BankReconciliationStatus.InProgress);
    expect(res.body.data.id).toBeUndefined();
    expect(res.body.data.bankAccountId).toBeUndefined();
  });

  it("matches, blocks self-approval (403), and completes via independent approver", async () => {
    const deps = createBankingDeps(ALL_KEYS);
    deps.repository.findReconciliationByUuid.mockResolvedValue(REC);
    deps.repository.findBankAccountById.mockResolvedValue(BA);
    deps.accountingValidation.getAccountFacts.mockResolvedValue({
      companyMatches: true,
      accountType: "ASSET",
      status: "ACTIVE",
      isPostingAccount: true,
      currentBalance: "50000.0000",
    });
    const matched = buildReconciliation({
      status: BankReconciliationStatus.Matched,
      adjustedSystemBalance: "49850.0000",
      differenceAmount: "0.0000",
      lines: [buildReconciliationLine()],
    });
    deps.repository.updateReconciliation.mockResolvedValue(matched);

    const matchRes = await request(buildApp(deps))
      .post(`/api/v1/bank-reconciliations/${REC.uuid}/match`)
      .send({
        lines: [{ lineType: BankReconciliationLineType.BankFee, description: "Service fee", amount: "-150.00" }],
      });
    expect(matchRes.status).toBe(200);
    expect(matchRes.body.data.status).toBe(BankReconciliationStatus.Matched);

    deps.repository.findReconciliationByUuid.mockResolvedValue(matched);
    const selfRes = await request(buildApp(deps, ACTOR_USER_UUID)).post(`/api/v1/bank-reconciliations/${REC.uuid}/complete`);
    expect(selfRes.status).toBe(403);
    expect(selfRes.body.error.code).toBe("BNK_RECONCILIATION_SELF_APPROVAL");

    deps.repository.updateReconciliation.mockResolvedValue(
      buildReconciliation({ ...matched, status: BankReconciliationStatus.Completed, approvedByUserUuid: APPROVER_USER_UUID }),
    );
    const okRes = await request(buildApp(deps, APPROVER_USER_UUID)).post(`/api/v1/bank-reconciliations/${REC.uuid}/complete`);
    expect(okRes.status).toBe(200);
    expect(okRes.body.data.status).toBe(BankReconciliationStatus.Completed);
  });

  it("fast-fails with 403 AUTHZ_PERMISSION_DENIED when permission is missing", async () => {
    const deps = createBankingDeps([]);
    const res = await request(buildApp(deps)).get("/api/v1/bank-reconciliations").query({ companyUuid: BA.companyUuid });

    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("AUTHZ_PERMISSION_DENIED");
    expect(deps.repository.listReconciliationsByCompany).not.toHaveBeenCalled();
  });
});
