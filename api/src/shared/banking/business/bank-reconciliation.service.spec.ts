import {
  completeReconciliation,
  createReconciliation,
  matchReconciliation,
  postReconciliationAdjustment,
} from "./bank-reconciliation.service";
import { RECONCILIATION_PERMISSIONS } from "./bank-reconciliation-authorization";
import { BankReconciliationLineType } from "../domain/enums/bank-reconciliation-line-type.enum";
import { BankReconciliationStatus } from "../domain/enums/bank-reconciliation-status.enum";
import {
  BankReconciliationNotBalancedError,
  BankReconciliationSelfApprovalError,
  InvalidBankReconciliationStatusTransitionError,
  PermissionDeniedError,
} from "../domain/errors/banking.errors";
import {
  ACTOR_USER_UUID,
  APPROVER_USER_UUID,
  buildBankAccount,
  buildReconciliation,
  buildReconciliationLine,
  createBankingDeps,
} from "./test-support/fixtures";

const TENANT_ID = 1n;
const STATEMENT_DATE = new Date("2027-03-31T00:00:00.000Z");
const FEE_ACCOUNT_UUID = "00000000-0000-0000-0000-00000000ee01";

describe("bank-reconciliation.service (Ch.64, ADR-027)", () => {
  it("reconciles Example 64.11 ($50,000 system vs $49,850 statement with -$150 bank fee)", async () => {
    const deps = createBankingDeps([
      RECONCILIATION_PERMISSIONS.create,
      RECONCILIATION_PERMISSIONS.match,
      RECONCILIATION_PERMISSIONS.complete,
    ]);
    const ba = buildBankAccount();
    deps.repository.findBankAccountByUuid.mockResolvedValue(ba);
    deps.repository.findBankAccountById.mockResolvedValue(ba);
    deps.accountingValidation.getAccountFacts.mockResolvedValue({
      companyMatches: true,
      accountType: "ASSET",
      status: "ACTIVE",
      isPostingAccount: true,
      currentBalance: "50000.0000",
    });
    deps.repository.createReconciliation.mockImplementation(async (_t, props) =>
      buildReconciliation({
        statementEndingBalance: props.statementEndingBalance,
        systemBalance: props.systemBalance,
        adjustedSystemBalance: props.adjustedSystemBalance,
        differenceAmount: props.differenceAmount,
      }),
    );

    const created = await createReconciliation(
      {
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        bankAccountUuid: ba.uuid,
        statementDate: STATEMENT_DATE,
        statementEndingBalance: "49850.00",
      },
      deps,
    );
    expect(created.systemBalance).toBe("50000.0000");
    expect(created.differenceAmount).toBe("150.0000");
    expect(created.status).toBe(BankReconciliationStatus.InProgress);

    deps.repository.findReconciliationByUuid.mockResolvedValue(created);
    deps.repository.updateReconciliation.mockImplementation(async (_t, _u, props, lines) =>
      buildReconciliation({
        ...created,
        status: props.status,
        adjustedSystemBalance: props.adjustedSystemBalance,
        timingDifferenceTotal: props.timingDifferenceTotal,
        differenceAmount: props.differenceAmount,
        matchedAt: props.matchedAt,
        lines: (lines ?? []).map((l) =>
          buildReconciliationLine({ lineType: l.lineType, description: l.description, amount: l.amount, isCleared: l.isCleared }),
        ),
      }),
    );

    const matched = await matchReconciliation(
      {
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        reconciliationUuid: created.uuid,
        lines: [{ lineType: BankReconciliationLineType.BankFee, description: "Bank service fee", amount: "-150.00" }],
      },
      deps,
    );
    expect(matched.status).toBe(BankReconciliationStatus.Matched);
    expect(matched.adjustedSystemBalance).toBe("49850.0000");
    expect(matched.differenceAmount).toBe("0.0000");

    // Post adjusting Journal Entry for the -$150 bank fee (Debit Fee Expense, Credit Bank GL).
    deps.repository.findReconciliationByUuid.mockResolvedValue(matched);
    await postReconciliationAdjustment(
      {
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        reconciliationUuid: matched.uuid,
        lineUuid: matched.lines[0]!.uuid,
        counterAccountUuid: FEE_ACCOUNT_UUID,
      },
      deps,
    );
    expect(deps.accountingJournalPosting.createAndPostJournalEntry).toHaveBeenCalledWith(
      expect.objectContaining({
        lines: [
          { accountUuid: FEE_ACCOUNT_UUID, debitAmount: "150.0000", creditAmount: "0" },
          { accountUuid: ba.accountUuid, debitAmount: "0", creditAmount: "150.0000" },
        ],
      }),
    );

    // Self-approval blocked (REC-003).
    await expect(
      completeReconciliation({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, reconciliationUuid: matched.uuid }, deps),
    ).rejects.toBeInstanceOf(BankReconciliationSelfApprovalError);

    // Independent approver completes reconciliation.
    deps.repository.updateReconciliation.mockImplementation(async (_t, _u, props) =>
      buildReconciliation({ ...matched, status: props.status, approvedByUserUuid: props.approvedByUserUuid, completedAt: props.completedAt }),
    );
    const completed = await completeReconciliation(
      { tenantId: TENANT_ID, userUuid: APPROVER_USER_UUID, reconciliationUuid: matched.uuid },
      deps,
    );
    expect(completed.status).toBe(BankReconciliationStatus.Completed);
  });

  it("blocks completing unbalanced or non-MATCHED reconciliations and enforces AUTHZ-003", async () => {
    const deps = createBankingDeps([RECONCILIATION_PERMISSIONS.complete]);
    deps.repository.findReconciliationByUuid.mockResolvedValue(buildReconciliation({ status: BankReconciliationStatus.InProgress }));
    await expect(
      completeReconciliation({ tenantId: TENANT_ID, userUuid: APPROVER_USER_UUID, reconciliationUuid: "00000000-0000-0000-0000-000000003310" }, deps),
    ).rejects.toBeInstanceOf(InvalidBankReconciliationStatusTransitionError);

    deps.repository.findReconciliationByUuid.mockResolvedValue(
      buildReconciliation({ status: BankReconciliationStatus.Matched, differenceAmount: "10.0000" }),
    );
    await expect(
      completeReconciliation({ tenantId: TENANT_ID, userUuid: APPROVER_USER_UUID, reconciliationUuid: "00000000-0000-0000-0000-000000003310" }, deps),
    ).rejects.toBeInstanceOf(BankReconciliationNotBalancedError);

    const denied = createBankingDeps([]);
    await expect(
      completeReconciliation({ tenantId: TENANT_ID, userUuid: APPROVER_USER_UUID, reconciliationUuid: "00000000-0000-0000-0000-000000003310" }, denied),
    ).rejects.toBeInstanceOf(PermissionDeniedError);
  });
});
