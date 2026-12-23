import { allocateCollection, createCollection, getArAging, getCollection } from "./collection.service";
import { InvoiceStatus } from "../domain/enums/invoice-status.enum";
import { PaymentMethod } from "../domain/enums/payment-method.enum";
import {
  CollectionAllocationExceedsAvailableError,
  CollectionAllocationExceedsInvoiceBalanceError,
  CollectionAlreadyExistsError,
  CollectionInvoiceMismatchError,
  CollectionNotFoundError,
  CollectionPostingFailedError,
  PermissionDeniedError,
} from "../domain/errors/sales.errors";
import {
  ACTOR_USER_UUID,
  buildCollection,
  buildCustomer,
  buildInvoice,
  createFakeAuthorizationPermissionCheckContract,
  createPriceListLineDeps,
} from "./test-support/fixtures";

const TENANT_ID = 1n;
const CASH_ACCOUNT = "00000000-0000-0000-0000-000000000211";
const AR_ACCOUNT = "00000000-0000-0000-0000-000000000201";
const CURRENCY_UUID = "00000000-0000-0000-0000-000000000900";
const day = (iso: string) => new Date(`${iso}T00:00:00.000Z`);

describe("Collections service (Ch.53, COL-001–COL-003, ADR-016)", () => {
  it("records full payment Collection (Example 53.11: $42.48), posts JE, and marks Invoice PAID", async () => {
    const deps = createPriceListLineDeps();
    const customer = buildCustomer({ id: 1n });
    const invoice = buildInvoice({
      status: InvoiceStatus.Posted,
      totalAmount: "42.4800",
      paidAmount: "0.0000",
      creditedAmount: "0.0000",
    });
    deps.repository.findCustomerByUuid.mockResolvedValue(customer);
    deps.repository.findCollectionByNumber.mockResolvedValue(null);
    deps.repository.findInvoiceByUuid.mockResolvedValue(invoice);
    deps.repository.createCollection.mockImplementation(async (_t, props) => buildCollection({ ...props }));

    const result = await createCollection(
      {
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        companyUuid: customer.companyUuid,
        customerUuid: customer.uuid,
        collectionNumber: "COL-2027-001",
        currencyUuid: CURRENCY_UUID,
        collectionDate: day("2027-02-25"),
        paymentMethod: PaymentMethod.BankTransfer,
        totalAmount: "42.48",
        cashOrBankAccountUuid: CASH_ACCOUNT,
        receivableAccountUuid: AR_ACCOUNT,
        allocations: [{ invoiceUuid: invoice.uuid, allocatedAmount: "42.48" }],
      },
      deps,
    );

    expect(result.allocatedAmount).toBe("42.4800");
    expect(result.unallocatedAmount).toBe("0.0000");
    expect(deps.accountingJournalPosting.createAndPostJournalEntry).toHaveBeenCalledWith(
      expect.objectContaining({
        lines: [
          { accountUuid: CASH_ACCOUNT, debitAmount: "42.4800", creditAmount: "0" },
          { accountUuid: AR_ACCOUNT, debitAmount: "0", creditAmount: "42.4800" },
        ],
      }),
    );
    expect(deps.repository.updateInvoice).toHaveBeenCalledWith(
      TENANT_ID,
      invoice.uuid,
      expect.objectContaining({ paidAmount: "42.4800", status: InvoiceStatus.Paid }),
      "fake-tx",
    );
  });

  it("retains overpayment as on-account credit (COL-003) and accounts for prior Credit Notes", async () => {
    const deps = createPriceListLineDeps();
    const customer = buildCustomer({ id: 1n });
    const invoice = buildInvoice({
      status: InvoiceStatus.PartiallyPaid,
      totalAmount: "100.0000",
      paidAmount: "20.0000",
      creditedAmount: "30.0000", // remaining balance = 50.0000
    });
    deps.repository.findCustomerByUuid.mockResolvedValue(customer);
    deps.repository.findCollectionByNumber.mockResolvedValue(null);
    deps.repository.findInvoiceByUuid.mockResolvedValue(invoice);
    deps.repository.createCollection.mockImplementation(async (_t, props) => buildCollection({ ...props }));

    const result = await createCollection(
      {
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        companyUuid: customer.companyUuid,
        customerUuid: customer.uuid,
        collectionNumber: "COL-2027-002",
        currencyUuid: CURRENCY_UUID,
        collectionDate: day("2027-02-25"),
        paymentMethod: PaymentMethod.Cash,
        totalAmount: "80",
        cashOrBankAccountUuid: CASH_ACCOUNT,
        receivableAccountUuid: AR_ACCOUNT,
        allocations: [{ invoiceUuid: invoice.uuid, allocatedAmount: "50" }],
      },
      deps,
    );

    expect(result.allocatedAmount).toBe("50.0000");
    expect(result.unallocatedAmount).toBe("30.0000");
    expect(deps.repository.updateInvoice).toHaveBeenCalledWith(
      TENANT_ID,
      invoice.uuid,
      expect.objectContaining({ paidAmount: "70.0000", status: InvoiceStatus.Paid }),
      "fake-tx",
    );
  });

  it("rejects allocation exceeding Invoice balance (COL-001), duplicate number, and mismatched Customer", async () => {
    const deps = createPriceListLineDeps();
    const customer = buildCustomer({ id: 1n });
    deps.repository.findCustomerByUuid.mockResolvedValue(customer);
    deps.repository.findCollectionByNumber.mockResolvedValue(null);
    deps.repository.findInvoiceByUuid.mockResolvedValue(
      buildInvoice({ status: InvoiceStatus.Posted, totalAmount: "100.0000", paidAmount: "60.0000", creditedAmount: "0.0000" }),
    );

    await expect(
      createCollection(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          companyUuid: customer.companyUuid,
          customerUuid: customer.uuid,
          collectionNumber: "COL-X",
          currencyUuid: CURRENCY_UUID,
          collectionDate: day("2027-02-25"),
          paymentMethod: PaymentMethod.Card,
          totalAmount: "50",
          cashOrBankAccountUuid: CASH_ACCOUNT,
          receivableAccountUuid: AR_ACCOUNT,
          allocations: [{ invoiceUuid: buildInvoice().uuid, allocatedAmount: "45" }],
        },
        deps,
      ),
    ).rejects.toThrow(CollectionAllocationExceedsInvoiceBalanceError);

    deps.repository.findInvoiceByUuid.mockResolvedValue(buildInvoice({ customerId: 999n, status: InvoiceStatus.Posted }));
    await expect(
      createCollection(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          companyUuid: customer.companyUuid,
          customerUuid: customer.uuid,
          collectionNumber: "COL-M",
          currencyUuid: CURRENCY_UUID,
          collectionDate: day("2027-02-25"),
          paymentMethod: PaymentMethod.Card,
          totalAmount: "50",
          cashOrBankAccountUuid: CASH_ACCOUNT,
          receivableAccountUuid: AR_ACCOUNT,
          allocations: [{ invoiceUuid: buildInvoice().uuid, allocatedAmount: "10" }],
        },
        deps,
      ),
    ).rejects.toThrow(CollectionInvoiceMismatchError);

    deps.repository.findCollectionByNumber.mockResolvedValue(buildCollection());
    await expect(
      createCollection(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          companyUuid: customer.companyUuid,
          customerUuid: customer.uuid,
          collectionNumber: "COL-2027-001",
          currencyUuid: CURRENCY_UUID,
          collectionDate: day("2027-02-25"),
          paymentMethod: PaymentMethod.Card,
          totalAmount: "10",
          cashOrBankAccountUuid: CASH_ACCOUNT,
          receivableAccountUuid: AR_ACCOUNT,
        },
        deps,
      ),
    ).rejects.toThrow(CollectionAlreadyExistsError);
  });

  it("allocates remaining unallocated credit later (COL-002/COL-003) and rejects over-allocation", async () => {
    const deps = createPriceListLineDeps();
    const collection = buildCollection({
      totalAmount: "100.0000",
      allocatedAmount: "40.0000",
      unallocatedAmount: "60.0000",
      allocations: [],
    });
    const invoice = buildInvoice({
      uuid: "00000000-0000-0000-0000-000000002222",
      id: 222n,
      status: InvoiceStatus.Posted,
      totalAmount: "100.0000",
      paidAmount: "0.0000",
      creditedAmount: "0.0000",
    });
    deps.repository.findCollectionByUuid.mockResolvedValue(collection);
    deps.repository.findInvoiceByUuid.mockResolvedValue(invoice);
    deps.repository.updateCollection.mockImplementation(async (_t, _u, props) =>
      buildCollection({ ...collection, allocatedAmount: props.allocatedAmount, unallocatedAmount: props.unallocatedAmount }),
    );

    await expect(
      allocateCollection(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          collectionUuid: collection.uuid,
          allocations: [{ invoiceUuid: invoice.uuid, allocatedAmount: "70" }],
        },
        deps,
      ),
    ).rejects.toThrow(CollectionAllocationExceedsAvailableError);

    const updated = await allocateCollection(
      {
        tenantId: TENANT_ID,
        userUuid: ACTOR_USER_UUID,
        collectionUuid: collection.uuid,
        allocations: [{ invoiceUuid: invoice.uuid, allocatedAmount: "45" }],
      },
      deps,
    );

    expect(updated.allocatedAmount).toBe("85.0000");
    expect(updated.unallocatedAmount).toBe("15.0000");
    expect(deps.repository.updateInvoice).toHaveBeenCalledWith(
      TENANT_ID,
      invoice.uuid,
      expect.objectContaining({ paidAmount: "45.0000", status: InvoiceStatus.PartiallyPaid }),
      "fake-tx",
    );
  });

  it("computes AR aging buckets accurately (§53.16)", async () => {
    const deps = createPriceListLineDeps();
    deps.repository.listInvoicesByCompany.mockResolvedValue([
      buildInvoice({ uuid: "i1", invoiceNumber: "INV-1", status: InvoiceStatus.Posted, dueDate: day("2027-03-10"), totalAmount: "100.0000" }),
      buildInvoice({ uuid: "i2", invoiceNumber: "INV-2", status: InvoiceStatus.Posted, dueDate: day("2027-02-15"), totalAmount: "200.0000" }), // 15 days
      buildInvoice({ uuid: "i3", invoiceNumber: "INV-3", status: InvoiceStatus.PartiallyPaid, dueDate: day("2027-01-15"), totalAmount: "300.0000", paidAmount: "50.0000" }), // 46 days, 250 due
      buildInvoice({ uuid: "i4", invoiceNumber: "INV-4", status: InvoiceStatus.Posted, dueDate: day("2026-12-15"), totalAmount: "400.0000" }), // 77 days
      buildInvoice({ uuid: "i5", invoiceNumber: "INV-5", status: InvoiceStatus.Posted, dueDate: day("2026-11-01"), totalAmount: "500.0000" }), // 121 days
      buildInvoice({ uuid: "i6", invoiceNumber: "INV-6", status: InvoiceStatus.Paid, dueDate: day("2026-11-01"), totalAmount: "999.0000", paidAmount: "999.0000" }),
    ]);

    const aging = await getArAging(
      { tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, companyUuid: buildCustomer().companyUuid, asOfDate: day("2027-03-02") },
      deps,
    );

    expect(aging.current).toBe("100.0000");
    expect(aging.days1To30).toBe("200.0000");
    expect(aging.days31To60).toBe("250.0000");
    expect(aging.days61To90).toBe("400.0000");
    expect(aging.days90Plus).toBe("500.0000");
    expect(aging.totalOutstanding).toBe("1450.0000");
    expect(aging.items).toHaveLength(5);
  });

  it("handles posting failure, missing collection, and AUTHZ-003 denials", async () => {
    const deps = createPriceListLineDeps();
    const customer = buildCustomer({ id: 1n });
    deps.repository.findCustomerByUuid.mockResolvedValue(customer);
    deps.repository.findCollectionByNumber.mockResolvedValue(null);
    deps.accountingJournalPosting.createAndPostJournalEntry.mockResolvedValue({ ok: false, reason: "Account locked" });

    await expect(
      createCollection(
        {
          tenantId: TENANT_ID,
          userUuid: ACTOR_USER_UUID,
          companyUuid: customer.companyUuid,
          customerUuid: customer.uuid,
          collectionNumber: "COL-FAIL",
          currencyUuid: CURRENCY_UUID,
          collectionDate: day("2027-02-25"),
          paymentMethod: PaymentMethod.Other,
          totalAmount: "10",
          cashOrBankAccountUuid: CASH_ACCOUNT,
          receivableAccountUuid: AR_ACCOUNT,
        },
        deps,
      ),
    ).rejects.toThrow(CollectionPostingFailedError);

    deps.repository.findCollectionByUuid.mockResolvedValue(null);
    await expect(getCollection({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, collectionUuid: "missing" }, deps)).rejects.toThrow(
      CollectionNotFoundError,
    );

    deps.authorizationPermissionCheck = createFakeAuthorizationPermissionCheckContract([]);
    await expect(
      getArAging({ tenantId: TENANT_ID, userUuid: ACTOR_USER_UUID, companyUuid: customer.companyUuid, asOfDate: day("2027-03-02") }, deps),
    ).rejects.toThrow(PermissionDeniedError);
  });
});
