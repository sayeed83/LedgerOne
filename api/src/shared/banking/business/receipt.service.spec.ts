import { createReceipt, postReceipt } from "./receipt.service";
import { RECEIPT_PERMISSIONS } from "./receipt-authorization";
import { BankAccountStatus } from "../domain/enums/bank-account-status.enum";
import { ReceiptPaymentMethod } from "../domain/enums/receipt-payment-method.enum";
import { ReceiptSourceType } from "../domain/enums/receipt-source-type.enum";
import { ReceiptStatus } from "../domain/enums/receipt-status.enum";
import {
  InvalidReceiptStatusTransitionError,
  PermissionDeniedError,
  ReceiptAllocationExceedsAmountError,
  ReceiptBankAccountNotActiveError,
  ReceiptPostingFailedError,
  ReceiptValidationError,
} from "../domain/errors/banking.errors";
import { ACTOR_USER_UUID, buildBankAccount, buildReceipt, createBankingDeps } from "./test-support/fixtures";

const TENANT_ID = 1n;
const RECEIPT_DATE = new Date("2027-03-11T00:00:00.000Z");
const CUSTOMER_UUID = "00000000-0000-0000-0000-000000000200";
const AR_ACCOUNT_UUID = "00000000-0000-0000-0000-00000000aa02";
const INVOICE_UUID = "00000000-0000-0000-0000-000000001100";

describe("receipt.service (Ch.62, ADR-025)", () => {
  it("creates a Draft Customer Receipt matching Example 62.11 / 53.11 ($42.48 allocated)", async () => {
    const deps = createBankingDeps([RECEIPT_PERMISSIONS.create]);
    const ba = buildBankAccount();
    deps.repository.findBankAccountByUuid.mockResolvedValue(ba);
    deps.repository.findReceiptByNumber.mockResolvedValue(null);
    deps.repository.createReceipt.mockImplementation(async (_t, props, allocations) =>
      buildReceipt({
        receiptNumber: props.receiptNumber,
        amount: props.amount,
        sourceType: props.sourceType,
        allocations: allocations.map((a, idx) => ({
          id: BigInt(11 + idx),
          uuid: `00000000-0000-0000-0000-00000000311${idx + 1}`,
          tenantId: TENANT_ID,
          receiptId: 10n,
          invoiceUuid: a.invoiceUuid,
          allocatedAmount: a.allocatedAmount,
          createdAt: RECEIPT_DATE,
          updatedAt: RECEIPT_DATE,
          createdBy: null,
          updatedBy: null,
          deletedAt: null,
        })),
      }),
    );

    const receipt = await createReceipt(
      {
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        bankAccountUuid: ba.uuid,
        receiptNumber: "RCP-2027-001",
        receiptDate: RECEIPT_DATE,
        sourceType: ReceiptSourceType.Customer,
        customerUuid: CUSTOMER_UUID,
        counterAccountUuid: AR_ACCOUNT_UUID,
        paymentMethod: ReceiptPaymentMethod.BankTransfer,
        amount: "42.48",
        allocations: [{ invoiceUuid: INVOICE_UUID, allocatedAmount: "42.48" }],
      },
      deps,
    );

    expect(receipt.status).toBe(ReceiptStatus.Draft);
    expect(receipt.amount).toBe("42.4800");
    expect(receipt.allocations[0]!.allocatedAmount).toBe("42.4800");
  });

  it("rejects inactive Bank Account, non-positive amount, missing customerUuid, and over-allocation (RCP-001/RCP-002)", async () => {
    const deps = createBankingDeps([RECEIPT_PERMISSIONS.create]);
    deps.repository.findBankAccountByUuid.mockResolvedValue(buildBankAccount({ status: BankAccountStatus.Inactive }));
    await expect(
      createReceipt(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          bankAccountUuid: "00000000-0000-0000-0000-000000003001",
          receiptNumber: "RCP-2",
          receiptDate: RECEIPT_DATE,
          sourceType: ReceiptSourceType.Other,
          counterAccountUuid: AR_ACCOUNT_UUID,
          paymentMethod: ReceiptPaymentMethod.Cash,
          amount: "100",
        },
        deps,
      ),
    ).rejects.toBeInstanceOf(ReceiptBankAccountNotActiveError);

    deps.repository.findBankAccountByUuid.mockResolvedValue(buildBankAccount());
    await expect(
      createReceipt(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          bankAccountUuid: "00000000-0000-0000-0000-000000003001",
          receiptNumber: "RCP-3",
          receiptDate: RECEIPT_DATE,
          sourceType: ReceiptSourceType.Other,
          counterAccountUuid: AR_ACCOUNT_UUID,
          paymentMethod: ReceiptPaymentMethod.Cash,
          amount: "0",
        },
        deps,
      ),
    ).rejects.toBeInstanceOf(ReceiptValidationError);

    deps.repository.findReceiptByNumber.mockResolvedValue(null);
    await expect(
      createReceipt(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          bankAccountUuid: "00000000-0000-0000-0000-000000003001",
          receiptNumber: "RCP-4",
          receiptDate: RECEIPT_DATE,
          sourceType: ReceiptSourceType.Customer,
          counterAccountUuid: AR_ACCOUNT_UUID,
          paymentMethod: ReceiptPaymentMethod.BankTransfer,
          amount: "50",
        },
        deps,
      ),
    ).rejects.toBeInstanceOf(ReceiptValidationError);

    await expect(
      createReceipt(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          bankAccountUuid: "00000000-0000-0000-0000-000000003001",
          receiptNumber: "RCP-5",
          receiptDate: RECEIPT_DATE,
          sourceType: ReceiptSourceType.Customer,
          customerUuid: CUSTOMER_UUID,
          counterAccountUuid: AR_ACCOUNT_UUID,
          paymentMethod: ReceiptPaymentMethod.BankTransfer,
          amount: "40",
          allocations: [{ invoiceUuid: INVOICE_UUID, allocatedAmount: "50" }],
        },
        deps,
      ),
    ).rejects.toBeInstanceOf(ReceiptAllocationExceedsAmountError);
  });

  it("posts a Draft Receipt generating Debit Bank GL / Credit Counter GL (RCP-003)", async () => {
    const deps = createBankingDeps([RECEIPT_PERMISSIONS.post]);
    const receipt = buildReceipt({ status: ReceiptStatus.Draft, amount: "42.4800" });
    const ba = buildBankAccount({ accountUuid: "00000000-0000-0000-0000-00000000aa01" });
    deps.repository.findReceiptByUuid.mockResolvedValue(receipt);
    deps.repository.findBankAccountById.mockResolvedValue(ba);
    deps.repository.updateReceipt.mockImplementation(async (_t, _u, props) =>
      buildReceipt({ ...receipt, status: props.status, journalEntryUuid: props.journalEntryUuid, postedAt: props.postedAt }),
    );

    const posted = await postReceipt({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, receiptUuid: receipt.uuid }, deps);
    expect(posted.status).toBe(ReceiptStatus.Posted);
    expect(posted.journalEntryUuid).toBe("00000000-0000-0000-0000-000000003199");
    expect(deps.accountingJournalPosting.createAndPostJournalEntry).toHaveBeenCalledWith(
      expect.objectContaining({
        lines: [
          { accountUuid: ba.accountUuid, debitAmount: "42.4800", creditAmount: "0" },
          { accountUuid: receipt.counterAccountUuid, debitAmount: "0", creditAmount: "42.4800" },
        ],
      }),
    );
  });

  it("rejects posting failure, double-posting, and missing permission (AUTHZ-003)", async () => {
    const deps = createBankingDeps([RECEIPT_PERMISSIONS.post]);
    deps.repository.findReceiptByUuid.mockResolvedValue(buildReceipt({ status: ReceiptStatus.Posted }));
    await expect(
      postReceipt({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, receiptUuid: "00000000-0000-0000-0000-000000003110" }, deps),
    ).rejects.toBeInstanceOf(InvalidReceiptStatusTransitionError);

    deps.repository.findReceiptByUuid.mockResolvedValue(buildReceipt({ status: ReceiptStatus.Draft }));
    deps.repository.findBankAccountById.mockResolvedValue(buildBankAccount());
    deps.accountingJournalPosting.createAndPostJournalEntry.mockResolvedValue({ ok: false, reason: "Unbalanced" });
    await expect(
      postReceipt({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, receiptUuid: "00000000-0000-0000-0000-000000003110" }, deps),
    ).rejects.toBeInstanceOf(ReceiptPostingFailedError);

    const denied = createBankingDeps([]);
    await expect(
      postReceipt({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, receiptUuid: "00000000-0000-0000-0000-000000003110" }, denied),
    ).rejects.toBeInstanceOf(PermissionDeniedError);
  });
});
