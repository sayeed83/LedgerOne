import { createInvoice, getInvoice, listInvoicesByCompany, postInvoice } from "./invoice.service";
import { INVOICE_PERMISSIONS } from "./invoice-authorization";
import { InvoiceStatus } from "../domain/enums/invoice-status.enum";
import { SalesOrderStatus } from "../domain/enums/sales-order-status.enum";
import {
  CreditLimitExceededError,
  InvalidInvoiceStatusTransitionError,
  InvoicePostingFailedError,
  InvoiceQuantityExceedsRemainingError,
} from "../domain/errors/sales.errors";
import {
  ACTOR_USER_UUID,
  buildCustomer,
  buildInvoice,
  buildInvoiceLine,
  buildSalesOrder,
  buildSalesOrderLine,
  createFakeAuthorizationPermissionCheckContract,
  createPriceListLineDeps,
} from "./test-support/fixtures";

const day = (iso: string) => new Date(`${iso}T00:00:00.000Z`);
const AR_ACCOUNT = "00000000-0000-0000-0000-00000000aa01";
const REV_ACCOUNT = "00000000-0000-0000-0000-00000000aa02";
const TAX_ACCOUNT = "00000000-0000-0000-0000-00000000aa03";

function setupDeps(grantedKeys: readonly string[]) {
  const deps = createPriceListLineDeps();
  deps.authorizationPermissionCheck = createFakeAuthorizationPermissionCheckContract(grantedKeys);
  const order = buildSalesOrder({
    status: SalesOrderStatus.Delivered,
    lines: [
      buildSalesOrderLine({
        id: 70n,
        quantityOrdered: "600.000000",
        quantityDelivered: "600.000000",
        quantityInvoiced: "0.000000",
        unitPrice: "0.0600",
      }),
    ],
  });
  (deps.repository.findSalesOrderByUuid as jest.Mock).mockResolvedValue(order);
  (deps.repository.findSalesOrderById as jest.Mock).mockResolvedValue(order);
  (deps.repository.listCustomersByCompany as jest.Mock).mockResolvedValue([
    buildCustomer({ id: 1n, paymentTerms: "Net-30", creditLimit: "50000.0000" }),
  ]);
  (deps.repository.findInvoiceByNumber as jest.Mock).mockResolvedValue(null);
  (deps.repository.createInvoice as jest.Mock).mockResolvedValue(buildInvoice());
  (deps.repository.updateInvoice as jest.Mock).mockImplementation(async (_t, _u, props) =>
    buildInvoice({ ...(props.status ? { status: props.status } : {}), journalEntryUuid: props.journalEntryUuid ?? null }),
  );
  return { deps, order };
}

describe("Invoice Business services (Ch.50, ADR-013)", () => {
  it("computes Ch.50.11 worked example (600 * 0.06 = 36, 18% GST = 6.48, total = 42.48, Net-30 due date)", async () => {
    const { deps, order } = setupDeps([INVOICE_PERMISSIONS.create]);

    await createInvoice(
      {
        tenantId: 1n,
        userUuid: ACTOR_USER_UUID,
        salesOrderUuid: order.uuid,
        invoiceNumber: "INV-2027-001",
        postingDate: day("2027-02-01"),
        lines: [{ salesOrderLineUuid: order.lines[0]!.uuid, quantity: "600", taxRate: "18" }],
      },
      deps,
    );

    expect(deps.repository.createInvoice).toHaveBeenCalledWith(
      1n,
      expect.objectContaining({
        subtotalAmount: "36.0000",
        taxAmount: "6.4800",
        totalAmount: "42.4800",
        dueDate: day("2027-03-03"),
      }),
      [
        expect.objectContaining({
          lineSubtotal: "36.0000",
          taxRate: "18",
          taxAmount: "6.4800",
          lineTotal: "42.4800",
        }),
      ],
    );
  });

  it("rejects invoicing more than remaining uninvoiced quantity (INV-001)", async () => {
    const { deps, order } = setupDeps([INVOICE_PERMISSIONS.create]);
    await expect(
      createInvoice(
        {
          tenantId: 1n,
          userUuid: ACTOR_USER_UUID,
          salesOrderUuid: order.uuid,
          invoiceNumber: "INV-2027-002",
          postingDate: day("2027-02-01"),
          lines: [{ salesOrderLineUuid: order.lines[0]!.uuid, quantity: "601" }],
        },
        deps,
      ),
    ).rejects.toThrow(InvoiceQuantityExceedsRemainingError);
  });

  it("posts Invoice, generates balanced AR/Revenue/Tax Journal Entry (INV-002), and closes fully delivered/invoiced Sales Order", async () => {
    const { deps, order } = setupDeps([INVOICE_PERMISSIONS.post]);
    const draft = buildInvoice({
      subtotalAmount: "36.0000",
      taxAmount: "6.4800",
      totalAmount: "42.4800",
      lines: [buildInvoiceLine({ salesOrderLineId: 70n, quantity: "600.000000" })],
    });
    (deps.repository.findInvoiceByUuid as jest.Mock).mockResolvedValue(draft);

    const posted = await postInvoice(
      {
        tenantId: 1n,
        userUuid: ACTOR_USER_UUID,
        invoiceUuid: draft.uuid,
        receivableAccountUuid: AR_ACCOUNT,
        revenueAccountUuid: REV_ACCOUNT,
        taxPayableAccountUuid: TAX_ACCOUNT,
      },
      deps,
    );

    expect(posted.status).toBe(InvoiceStatus.Posted);
    expect(deps.accountingJournalPosting.createAndPostJournalEntry).toHaveBeenCalledWith(
      expect.objectContaining({
        lines: [
          { accountUuid: AR_ACCOUNT, debitAmount: "42.4800", creditAmount: "0" },
          { accountUuid: REV_ACCOUNT, debitAmount: "0", creditAmount: "36.0000" },
          { accountUuid: TAX_ACCOUNT, debitAmount: "0", creditAmount: "6.4800" },
        ],
      }),
    );
    expect(deps.repository.updateSalesOrder).toHaveBeenCalledWith(
      1n,
      order.uuid,
      { status: SalesOrderStatus.Closed, updatedBy: null },
      undefined,
      "fake-tx",
    );

    // Posting requires taxPayableAccountUuid when tax > 0
    await expect(
      postInvoice(
        {
          tenantId: 1n,
          userUuid: ACTOR_USER_UUID,
          invoiceUuid: draft.uuid,
          receivableAccountUuid: AR_ACCOUNT,
          revenueAccountUuid: REV_ACCOUNT,
        },
        deps,
      ),
    ).rejects.toThrow(InvoicePostingFailedError);

    // Credit limit check at posting
    (deps.repository.listCustomersByCompany as jest.Mock).mockResolvedValue([buildCustomer({ id: 1n, creditLimit: "10.0000" })]);
    await expect(
      postInvoice(
        {
          tenantId: 1n,
          userUuid: ACTOR_USER_UUID,
          invoiceUuid: draft.uuid,
          receivableAccountUuid: AR_ACCOUNT,
          revenueAccountUuid: REV_ACCOUNT,
          taxPayableAccountUuid: TAX_ACCOUNT,
        },
        deps,
      ),
    ).rejects.toThrow(CreditLimitExceededError);

    // Cannot re-post an already Posted Invoice (INV-004)
    (deps.repository.findInvoiceByUuid as jest.Mock).mockResolvedValue(buildInvoice({ status: InvoiceStatus.Posted }));
    await expect(
      postInvoice(
        {
          tenantId: 1n,
          userUuid: ACTOR_USER_UUID,
          invoiceUuid: draft.uuid,
          receivableAccountUuid: AR_ACCOUNT,
          revenueAccountUuid: REV_ACCOUNT,
          taxPayableAccountUuid: TAX_ACCOUNT,
        },
        deps,
      ),
    ).rejects.toThrow(InvalidInvoiceStatusTransitionError);
  });

  it("supports get and list queries", async () => {
    const { deps, order } = setupDeps([INVOICE_PERMISSIONS.view]);
    const invoice = buildInvoice();
    (deps.repository.findInvoiceByUuid as jest.Mock).mockResolvedValue(invoice);
    (deps.repository.listInvoicesByCompany as jest.Mock).mockResolvedValue([invoice]);

    expect(await getInvoice({ tenantId: 1n, userUuid: ACTOR_USER_UUID, invoiceUuid: invoice.uuid }, deps)).toBe(invoice);
    expect(await listInvoicesByCompany({ tenantId: 1n, userUuid: ACTOR_USER_UUID, companyUuid: order.companyUuid }, deps)).toEqual([invoice]);
  });
});
