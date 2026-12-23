import { bounceCheque, cancelCheque, clearCheque, createCheque } from "./cheque.service";
import { CHEQUE_PERMISSIONS } from "./cheque-authorization";
import { ChequeDirection } from "../domain/enums/cheque-direction.enum";
import { ChequeStatus } from "../domain/enums/cheque-status.enum";
import { PaymentStatus } from "../domain/enums/payment-status.enum";
import { ReceiptStatus } from "../domain/enums/receipt-status.enum";
import {
  ChequeAlreadyExistsError,
  ChequeReferenceError,
  InvalidChequeStatusTransitionError,
  PermissionDeniedError,
} from "../domain/errors/banking.errors";
import {
  ACTOR_USER_UUID,
  buildBankAccount,
  buildCheque,
  buildPayment,
  buildReceipt,
  createBankingDeps,
} from "./test-support/fixtures";

const TENANT_ID = 1n;
const ISSUE_DATE = new Date("2027-03-11T00:00:00.000Z");

describe("cheque.service (Ch.65, ADR-028)", () => {
  it("registers an Incoming Cheque linked to a Receipt (Example 65.11, CHQ-001)", async () => {
    const deps = createBankingDeps([CHEQUE_PERMISSIONS.create]);
    const receipt = buildReceipt({ status: ReceiptStatus.Posted, amount: "42.4800" });
    deps.repository.findReceiptByUuid.mockResolvedValue(receipt);
    deps.repository.findChequeByReceiptId.mockResolvedValue(null);
    deps.repository.findBankAccountById.mockResolvedValue(buildBankAccount());
    deps.repository.findChequeByNumber.mockResolvedValue(null);
    deps.repository.createCheque.mockImplementation(async (_t, props) =>
      buildCheque({
        chequeNumber: props.chequeNumber,
        direction: props.direction,
        amount: props.amount,
      }),
    );

    const cheque = await createCheque(
      {
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        receiptUuid: receipt.uuid,
        chequeNumber: "CHQ-000101",
        issueDate: ISSUE_DATE,
      },
      deps,
    );

    expect(cheque.direction).toBe(ChequeDirection.Incoming);
    expect(cheque.amount).toBe("42.4800");
    expect(cheque.status).toBe(ChequeStatus.Issued);
  });

  it("rejects linking both/neither Receipt & Payment (CHQ-001) and duplicate chequeNumber (Ch.65.8)", async () => {
    const deps = createBankingDeps([CHEQUE_PERMISSIONS.create]);
    await expect(
      createCheque(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          chequeNumber: "CHQ-1",
          issueDate: ISSUE_DATE,
        },
        deps,
      ),
    ).rejects.toBeInstanceOf(ChequeReferenceError);

    const receipt = buildReceipt();
    deps.repository.findReceiptByUuid.mockResolvedValue(receipt);
    deps.repository.findChequeByReceiptId.mockResolvedValue(null);
    deps.repository.findBankAccountById.mockResolvedValue(buildBankAccount());
    deps.repository.findChequeByNumber.mockResolvedValue(buildCheque());

    await expect(
      createCheque(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          receiptUuid: receipt.uuid,
          chequeNumber: "CHQ-000101",
          issueDate: ISSUE_DATE,
        },
        deps,
      ),
    ).rejects.toBeInstanceOf(ChequeAlreadyExistsError);
  });

  it("bounces a Posted Incoming Cheque posting reversing JE (Debit AR, Credit Bank, Example 65.11, CHQ-002)", async () => {
    const deps = createBankingDeps([CHEQUE_PERMISSIONS.bounce]);
    const ba = buildBankAccount({ accountUuid: "00000000-0000-0000-0000-00000000aa01" });
    const receipt = buildReceipt({ status: ReceiptStatus.Posted, counterAccountUuid: "00000000-0000-0000-0000-00000000aa02" });
    const cheque = buildCheque({ status: ChequeStatus.Issued, receiptId: receipt.id, paymentId: null, amount: "42.4800" });

    deps.repository.findChequeByUuid.mockResolvedValue(cheque);
    deps.repository.findBankAccountById.mockResolvedValue(ba);
    deps.repository.findReceiptById.mockResolvedValue(receipt);
    deps.repository.updateCheque.mockImplementation(async (_t, _u, props) =>
      buildCheque({ ...cheque, status: props.status, reversalJournalEntryUuid: props.reversalJournalEntryUuid, bouncedAt: props.bouncedAt }),
    );

    const bounced = await bounceCheque(
      { tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, chequeUuid: cheque.uuid, reason: "Insufficient funds" },
      deps,
    );
    expect(bounced.status).toBe(ChequeStatus.Bounced);
    expect(bounced.reversalJournalEntryUuid).toBe("00000000-0000-0000-0000-000000003199");
    expect(deps.accountingJournalPosting.createAndPostJournalEntry).toHaveBeenCalledWith(
      expect.objectContaining({
        lines: [
          { accountUuid: receipt.counterAccountUuid, debitAmount: "42.4800", creditAmount: "0" },
          { accountUuid: ba.accountUuid, debitAmount: "0", creditAmount: "42.4800" },
        ],
      }),
    );
  });

  it("cancels a Posted Outgoing Cheque posting reversing JE (Debit Bank, Credit AP, CHQ-003)", async () => {
    const deps = createBankingDeps([CHEQUE_PERMISSIONS.cancel]);
    const ba = buildBankAccount({ accountUuid: "00000000-0000-0000-0000-00000000aa01" });
    const payment = buildPayment({ status: PaymentStatus.Posted, counterAccountUuid: "00000000-0000-0000-0000-00000000aa02" });
    const cheque = buildCheque({
      status: ChequeStatus.Issued,
      direction: ChequeDirection.Outgoing,
      receiptId: null,
      paymentId: payment.id,
      amount: "29.5000",
    });

    deps.repository.findChequeByUuid.mockResolvedValue(cheque);
    deps.repository.findBankAccountById.mockResolvedValue(ba);
    deps.repository.findPaymentById.mockResolvedValue(payment);
    deps.repository.updateCheque.mockImplementation(async (_t, _u, props) =>
      buildCheque({ ...cheque, status: props.status, reversalJournalEntryUuid: props.reversalJournalEntryUuid, cancelledAt: props.cancelledAt }),
    );

    const cancelled = await cancelCheque(
      { tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, chequeUuid: cheque.uuid, reason: "Lost in mail" },
      deps,
    );
    expect(cancelled.status).toBe(ChequeStatus.Cancelled);
    expect(deps.accountingJournalPosting.createAndPostJournalEntry).toHaveBeenCalledWith(
      expect.objectContaining({
        lines: [
          { accountUuid: ba.accountUuid, debitAmount: "29.5000", creditAmount: "0" },
          { accountUuid: payment.counterAccountUuid, debitAmount: "0", creditAmount: "29.5000" },
        ],
      }),
    );
  });

  it("clears Issued cheque, blocks clearing again, and enforces AUTHZ-003", async () => {
    const deps = createBankingDeps([CHEQUE_PERMISSIONS.clear]);
    deps.repository.findChequeByUuid.mockResolvedValue(buildCheque({ status: ChequeStatus.Issued }));
    deps.repository.updateCheque.mockImplementation(async (_t, _u, props) =>
      buildCheque({ status: props.status, clearedAt: props.clearedAt }),
    );
    const cleared = await clearCheque({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, chequeUuid: "00000000-0000-0000-0000-000000003410" }, deps);
    expect(cleared.status).toBe(ChequeStatus.Cleared);

    deps.repository.findChequeByUuid.mockResolvedValue(cleared);
    await expect(
      clearCheque({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, chequeUuid: cleared.uuid }, deps),
    ).rejects.toBeInstanceOf(InvalidChequeStatusTransitionError);

    const denied = createBankingDeps([]);
    await expect(
      clearCheque({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, chequeUuid: cleared.uuid }, denied),
    ).rejects.toBeInstanceOf(PermissionDeniedError);
  });
});
