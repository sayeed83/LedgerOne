import {
  approvePayment,
  createPayment,
  postPayment,
  rejectPayment,
  submitPayment,
} from "./payment.service";
import { PAYMENT_PERMISSIONS } from "./payment-authorization";
import { PaymentRecipientType } from "../domain/enums/payment-recipient-type.enum";
import { PaymentStatus } from "../domain/enums/payment-status.enum";
import { ReceiptPaymentMethod } from "../domain/enums/receipt-payment-method.enum";
import {
  PaymentAllocationExceedsAmountError,
  PaymentApprovalRequiredError,
  PaymentInsufficientBalanceError,
  PaymentSelfApprovalError,
  PermissionDeniedError,
} from "../domain/errors/banking.errors";
import {
  ACTOR_USER_UUID,
  APPROVER_USER_UUID,
  buildBankAccount,
  buildPayment,
  createBankingDeps,
} from "./test-support/fixtures";

const TENANT_ID = 1n;
const PAYMENT_DATE = new Date("2027-03-12T00:00:00.000Z");
const VENDOR_UUID = "00000000-0000-0000-0000-000000002001";
const AP_ACCOUNT_UUID = "00000000-0000-0000-0000-00000000aa02";
const PINV_UUID = "00000000-0000-0000-0000-000000002410";

describe("payment.service (Ch.63, ADR-026)", () => {
  it("creates and posts a below-threshold Payment matching Example 63.11 ($29.50 Vendor payment)", async () => {
    const deps = createBankingDeps([PAYMENT_PERMISSIONS.create, PAYMENT_PERMISSIONS.post]);
    const ba = buildBankAccount();
    deps.repository.findBankAccountByUuid.mockResolvedValue(ba);
    deps.repository.findBankAccountById.mockResolvedValue(ba);
    deps.repository.findPaymentByNumber.mockResolvedValue(null);
    deps.accountingValidation.getAccountFacts.mockResolvedValue({
      companyMatches: true,
      accountType: "ASSET",
      status: "ACTIVE",
      isPostingAccount: true,
      currentBalance: "500.0000",
    });
    deps.repository.createPayment.mockImplementation(async (_t, props) =>
      buildPayment({
        amount: props.amount,
        requiresApproval: props.requiresApproval,
        initiatorUserUuid: props.initiatorUserUuid,
      }),
    );

    const draft = await createPayment(
      {
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        bankAccountUuid: ba.uuid,
        paymentNumber: "PAY-2027-001",
        paymentDate: PAYMENT_DATE,
        recipientType: PaymentRecipientType.Vendor,
        vendorUuid: VENDOR_UUID,
        counterAccountUuid: AP_ACCOUNT_UUID,
        paymentMethod: ReceiptPaymentMethod.BankTransfer,
        amount: "29.50",
        allocations: [{ purchaseInvoiceUuid: PINV_UUID, allocatedAmount: "29.50" }],
      },
      deps,
    );
    expect(draft.requiresApproval).toBe(false);
    expect(draft.status).toBe(PaymentStatus.Draft);

    deps.repository.findPaymentByUuid.mockResolvedValue(draft);
    deps.repository.updatePayment.mockImplementation(async (_t, _u, props) =>
      buildPayment({ ...draft, status: props.status, journalEntryUuid: props.journalEntryUuid, postedAt: props.postedAt }),
    );
    const posted = await postPayment({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, paymentUuid: draft.uuid }, deps);
    expect(posted.status).toBe(PaymentStatus.Posted);
    expect(deps.accountingJournalPosting.createAndPostJournalEntry).toHaveBeenCalledWith(
      expect.objectContaining({
        lines: [
          { accountUuid: AP_ACCOUNT_UUID, debitAmount: "29.5000", creditAmount: "0" },
          { accountUuid: ba.accountUuid, debitAmount: "0", creditAmount: "29.5000" },
        ],
      }),
    );
  });

  it("enforces sufficient balance unless allowOverdraft=true and caps allocations (PAY-001/PAY-002)", async () => {
    const deps = createBankingDeps([PAYMENT_PERMISSIONS.create]);
    const ba = buildBankAccount();
    deps.repository.findBankAccountByUuid.mockResolvedValue(ba);
    deps.repository.findPaymentByNumber.mockResolvedValue(null);
    deps.accountingValidation.getAccountFacts.mockResolvedValue({
      companyMatches: true,
      accountType: "ASSET",
      status: "ACTIVE",
      isPostingAccount: true,
      currentBalance: "10.0000",
    });

    await expect(
      createPayment(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          bankAccountUuid: ba.uuid,
          paymentNumber: "PAY-2",
          paymentDate: PAYMENT_DATE,
          recipientType: PaymentRecipientType.Vendor,
          vendorUuid: VENDOR_UUID,
          counterAccountUuid: AP_ACCOUNT_UUID,
          paymentMethod: ReceiptPaymentMethod.BankTransfer,
          amount: "29.50",
        },
        deps,
      ),
    ).rejects.toBeInstanceOf(PaymentInsufficientBalanceError);

    deps.repository.createPayment.mockImplementation(async (_t, props) =>
      buildPayment({ amount: props.amount, allowOverdraft: props.allowOverdraft }),
    );
    await expect(
      createPayment(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          bankAccountUuid: ba.uuid,
          paymentNumber: "PAY-3",
          paymentDate: PAYMENT_DATE,
          recipientType: PaymentRecipientType.Vendor,
          vendorUuid: VENDOR_UUID,
          counterAccountUuid: AP_ACCOUNT_UUID,
          paymentMethod: ReceiptPaymentMethod.BankTransfer,
          amount: "29.50",
          allowOverdraft: true,
          allocations: [{ purchaseInvoiceUuid: PINV_UUID, allocatedAmount: "30.00" }],
        },
        deps,
      ),
    ).rejects.toBeInstanceOf(PaymentAllocationExceedsAmountError);
  });

  it("enforces threshold approval (PAY-003) and self-approval prevention (PAY-004, APR-002)", async () => {
    const deps = createBankingDeps([
      PAYMENT_PERMISSIONS.create,
      PAYMENT_PERMISSIONS.submit,
      PAYMENT_PERMISSIONS.approve,
      PAYMENT_PERMISSIONS.post,
    ]);
    const ba = buildBankAccount();
    const highValue = buildPayment({
      amount: "2500.0000",
      requiresApproval: true,
      initiatorUserUuid: ACTOR_USER_UUID,
      status: PaymentStatus.Draft,
    });
    deps.repository.findPaymentByUuid.mockResolvedValue(highValue);
    await expect(
      postPayment({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, paymentUuid: highValue.uuid }, deps),
    ).rejects.toBeInstanceOf(PaymentApprovalRequiredError);

    deps.repository.updatePayment.mockImplementation(async (_t, _u, props) =>
      buildPayment({ ...highValue, status: props.status, approverUserUuid: props.approverUserUuid }),
    );
    const submitted = await submitPayment({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, paymentUuid: highValue.uuid }, deps);
    expect(submitted.status).toBe(PaymentStatus.PendingApproval);

    deps.repository.findPaymentByUuid.mockResolvedValue(submitted);
    await expect(
      approvePayment({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, paymentUuid: highValue.uuid }, deps),
    ).rejects.toBeInstanceOf(PaymentSelfApprovalError);
    await expect(
      rejectPayment({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, paymentUuid: highValue.uuid }, deps),
    ).rejects.toBeInstanceOf(PaymentSelfApprovalError);

    const approved = await approvePayment(
      { tenantId: TENANT_ID, userUuid: APPROVER_USER_UUID, paymentUuid: highValue.uuid },
      deps,
    );
    expect(approved.status).toBe(PaymentStatus.Approved);

    deps.repository.findPaymentByUuid.mockResolvedValue(approved);
    deps.repository.findBankAccountById.mockResolvedValue(ba);
    deps.accountingValidation.getAccountFacts.mockResolvedValue({
      companyMatches: true,
      accountType: "ASSET",
      status: "ACTIVE",
      isPostingAccount: true,
      currentBalance: "5000.0000",
    });
    const posted = await postPayment({ tenantId: TENANT_ID, userUuid: APPROVER_USER_UUID, paymentUuid: highValue.uuid }, deps);
    expect(posted.status).toBe(PaymentStatus.Posted);
  });

  it("enforces AUTHZ-003 permission checks", async () => {
    const denied = createBankingDeps([]);
    await expect(
      submitPayment({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, paymentUuid: "00000000-0000-0000-0000-000000003210" }, denied),
    ).rejects.toBeInstanceOf(PermissionDeniedError);
  });
});
