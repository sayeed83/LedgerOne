// Shared test fixtures/fakes for Business-layer unit tests
// (05_CODING_STANDARDS.md Ch.10.6 — a unit test constructs a fake `deps`
// object directly, no mocking framework/container required). Not a
// `.service.ts` file itself, so it carries no use-case naming suffix.
import type { IInventoryProductPricingContract, IInventoryStockReservationContract } from "../../../inventory/module.manifest";
import type { IOrganizationCompanyTimeZoneContract } from "../../../organization/module.manifest";
import type { IAuthorizationPermissionCheckContract } from "../../../authorization/module.manifest";
import type { IAccountingJournalPostingContract } from "../../../accounting/module.manifest";
import { Customer } from "../../domain/entities/customer.entity";
import { PriceList } from "../../domain/entities/price-list.entity";
import { PriceListLine } from "../../domain/entities/price-list-line.entity";
import { CustomerStatus } from "../../domain/enums/customer-status.enum";
import { QuotationStatus } from "../../domain/enums/quotation-status.enum";
import { SalesOrderStatus } from "../../domain/enums/sales-order-status.enum";
import { DeliveryStatus } from "../../domain/enums/delivery-status.enum";
import { InvoiceStatus } from "../../domain/enums/invoice-status.enum";
import { CreditNoteStatus } from "../../domain/enums/credit-note-status.enum";
import { CreditNoteReason } from "../../domain/enums/credit-note-reason.enum";
import { SalesReturnStatus } from "../../domain/enums/sales-return-status.enum";
import { PaymentMethod } from "../../domain/enums/payment-method.enum";
import { Quotation } from "../../domain/entities/quotation.entity";
import { QuotationLine } from "../../domain/entities/quotation-line.entity";
import { SalesOrder } from "../../domain/entities/sales-order.entity";
import { SalesOrderLine } from "../../domain/entities/sales-order-line.entity";
import { Delivery } from "../../domain/entities/delivery.entity";
import { DeliveryLine } from "../../domain/entities/delivery-line.entity";
import { Invoice } from "../../domain/entities/invoice.entity";
import { InvoiceLine } from "../../domain/entities/invoice-line.entity";
import { CreditNote } from "../../domain/entities/credit-note.entity";
import { CreditNoteLine } from "../../domain/entities/credit-note-line.entity";
import { SalesReturn } from "../../domain/entities/sales-return.entity";
import { SalesReturnLine } from "../../domain/entities/sales-return-line.entity";
import { Collection } from "../../domain/entities/collection.entity";
import { CollectionAllocation } from "../../domain/entities/collection-allocation.entity";
import { IClock } from "../../domain/interfaces/clock.interface";
import { ISalesRepository } from "../../domain/interfaces/sales-repository.interface";
import { ITransactionRunner } from "../../domain/interfaces/transaction-runner.interface";

/** Runs `fn` immediately against a sentinel `tx` value — no real Prisma transaction in unit tests (05_CODING_STANDARDS.md Ch.10.6), mirroring Inventory's own `createFakeTransactionRunner` exactly. */
export function createFakeTransactionRunner(): jest.Mocked<ITransactionRunner> {
  return {
    run: jest.fn((fn: (tx: unknown) => Promise<unknown>) => fn("fake-tx")),
  } as unknown as jest.Mocked<ITransactionRunner>;
}

/** Fixed-instant clock, mirroring Accounting's own `createFakeClock`. */
export function createFakeClock(now: Date = new Date("2026-04-20T00:00:00.000Z")): jest.Mocked<IClock> {
  return { now: jest.fn(() => now) };
}

/** Fake for Inventory's published Product pricing contract (ADR-005 §2) — no Inventory internals involved. */
export function createFakeInventoryProductPricingContract(): jest.Mocked<IInventoryProductPricingContract> {
  return { getProductPricingFacts: jest.fn() };
}

/** Fake for Inventory's published Stock reservation contract (ADR-011 §1). */
export function createFakeInventoryStockReservationContract(): jest.Mocked<IInventoryStockReservationContract> {
  return {
    reserveStock: jest.fn(async (_input) => ({ ok: true as const })),
    releaseStock: jest.fn(async (_input) => ({ ok: true as const })),
    issueReservedStock: jest.fn(async (_input) => ({
      ok: true as const,
      stockMovementUuid: "00000000-0000-0000-0000-000000000999",
    })),
    issueStock: jest.fn(async (_input) => ({
      ok: true as const,
      stockMovementUuid: "00000000-0000-0000-0000-000000001003",
    })),
    receiveReturnedStock: jest.fn(async (_input) => ({
      ok: true as const,
      stockMovementUuid: "00000000-0000-0000-0000-000000001001",
    })),
    receiveStock: jest.fn(async (_input) => ({
      ok: true as const,
      stockMovementUuid: "00000000-0000-0000-0000-000000001002",
    })),
  };
}

/** The caller every Price List use-case test acts as (server-derived identity, ADR-008 §6). */
export const ACTOR_USER_UUID = "00000000-0000-0000-0000-000000000077";

/**
 * Fake for Authorization's published permission-check contract (ADR-008) —
 * no Authorization internals or roles involved. Grants exactly
 * `grantedKeys`; omitted, grants every key (for tests about business rules,
 * not authorization).
 */
export function createFakeAuthorizationPermissionCheckContract(
  grantedKeys?: readonly string[],
): jest.Mocked<IAuthorizationPermissionCheckContract> {
  return {
    hasPermission: jest.fn(async ({ permissionKey }) => grantedKeys === undefined || grantedKeys.includes(permissionKey)),
  };
}

/** Fake for Organization's published Company Time Zone contract (ADR-005 §3) — no Organization internals involved. */
export function createFakeOrganizationCompanyTimeZoneContract(): jest.Mocked<IOrganizationCompanyTimeZoneContract> {
  return { getCompanyTimeZone: jest.fn() };
}

/** Fake for Accounting's published Journal Entry posting contract (ADR-013 §1). */
export function createFakeAccountingJournalPostingContract(): jest.Mocked<IAccountingJournalPostingContract> {
  return {
    createAndPostJournalEntry: jest.fn(async (_input) => ({
      ok: true as const,
      journalEntryUuid: "00000000-0000-0000-0000-000000000aaa",
    })),
  };
}

/**
 * Full deps for the Price List Line use cases: the Price List from
 * `buildPriceList()` is found, its Product is eligible (same Company, has a
 * base Unit), the Company's time zone is `timeZone`, and the clock is fixed at
 * `now` — by default UTC at 2027-02-15T12:00Z, so the Company's current date
 * is 2027-02-15.
 */
export function createPriceListLineDeps(
  options: { now?: Date; timeZone?: string } = {},
) {
  const repository = createFakeSalesRepository();
  (repository.findPriceListByUuid as jest.Mock).mockResolvedValue(buildPriceList());
  (repository.listPriceListLines as jest.Mock).mockResolvedValue([]);
  (repository.addPriceListLine as jest.Mock).mockImplementation(async (_t, priceListId, props) =>
    buildPriceListLine({ uuid: "00000000-0000-0000-0000-000000000499", priceListId, ...props }),
  );
  (repository.updatePriceListLine as jest.Mock).mockImplementation(async (_t, uuid, props) =>
    buildPriceListLine({ uuid, ...Object.fromEntries(Object.entries(props).filter(([, v]) => v !== undefined)) }),
  );

  const inventoryProductPricing = createFakeInventoryProductPricingContract();
  inventoryProductPricing.getProductPricingFacts.mockImplementation(async (_tenantId, productUuid) => ({
    productUuid,
    companyUuid: buildPriceList().companyUuid,
    hasBaseUnit: true,
  }));

  const organizationCompanyTimeZone = createFakeOrganizationCompanyTimeZoneContract();
  organizationCompanyTimeZone.getCompanyTimeZone.mockImplementation(async (_tenantId, companyUuid) => ({
    companyUuid,
    timeZone: options.timeZone ?? "UTC",
  }));

  return {
    repository,
    transactionRunner: createFakeTransactionRunner(),
    authorizationPermissionCheck: createFakeAuthorizationPermissionCheckContract(),
    inventoryProductPricing,
    inventoryStockReservation: createFakeInventoryStockReservationContract(),
    organizationCompanyTimeZone,
    accountingJournalPosting: createFakeAccountingJournalPostingContract(),
    clock: createFakeClock(options.now ?? new Date("2027-02-15T12:00:00.000Z")),
  };
}

/** "Wholesale" Price List of Company `...0100` (00_BUSINESS_RULES.md Ch.46.11), internal id 10. */
export function buildPriceList(overrides: Partial<PriceList> = {}): PriceList {
  const base = new PriceList(
    10n,
    "00000000-0000-0000-0000-000000000300",
    1n,
    "00000000-0000-0000-0000-000000000100",
    "Wholesale",
    "00000000-0000-0000-0000-000000000900",
    new Date("2026-01-01T00:00:00.000Z"),
    new Date("2026-01-01T00:00:00.000Z"),
    null,
    null,
    null,
  );
  return Object.assign(Object.create(PriceList.prototype), base, overrides) as PriceList;
}

/** A line on `buildPriceList()` (id 10) for Product `...0500`: minimum quantity 1 at 0.08 from 2027-01-01, open-ended (Ch.46.11). */
export function buildPriceListLine(overrides: Partial<PriceListLine> = {}): PriceListLine {
  const base = new PriceListLine(
    20n,
    "00000000-0000-0000-0000-000000000400",
    1n,
    10n,
    "00000000-0000-0000-0000-000000000500",
    "0.08",
    "1",
    new Date("2027-01-01T00:00:00.000Z"),
    null,
    new Date("2026-01-01T00:00:00.000Z"),
    new Date("2026-01-01T00:00:00.000Z"),
    null,
    null,
    null,
  );
  return Object.assign(Object.create(PriceListLine.prototype), base, overrides) as PriceListLine;
}

export function buildCustomer(overrides: Partial<Customer> = {}): Customer {
  const base = new Customer(
    1n,
    "00000000-0000-0000-0000-000000000001",
    1n,
    "00000000-0000-0000-0000-000000000100",
    "Regional Hardware Store",
    "221B Baker Street",
    null,
    "London",
    null,
    "NW1 6XE",
    "GB",
    "50000.0000",
    "Net-30",
    CustomerStatus.Prospect,
    null,
    new Date("2026-01-01T00:00:00.000Z"),
    new Date("2026-01-01T00:00:00.000Z"),
    null,
    null,
    null,
  );
  return Object.assign(Object.create(Customer.prototype), base, overrides) as Customer;
}

export function createFakeSalesRepository(): jest.Mocked<ISalesRepository> {
  return {
    createCustomer: jest.fn(),
    updateCustomer: jest.fn(),
    findCustomerByUuid: jest.fn(),
    findCustomerByName: jest.fn(),
    listCustomersByCompany: jest.fn(),
    listCustomers: jest.fn(),
    createPriceList: jest.fn(),
    updatePriceList: jest.fn(),
    findPriceListByUuid: jest.fn(),
    findPriceListByName: jest.fn(),
    listPriceListsByCompany: jest.fn(),
    addPriceListLine: jest.fn(),
    updatePriceListLine: jest.fn(),
    removePriceListLine: jest.fn(),
    findPriceListLineByUuid: jest.fn(),
    listPriceListLines: jest.fn(),
    createQuotation: jest.fn(),
    updateQuotation: jest.fn(),
    findQuotationByUuid: jest.fn(),
    findQuotationByNumber: jest.fn(),
    listQuotationsByCompany: jest.fn(),
    createSalesOrder: jest.fn(),
    updateSalesOrder: jest.fn(),
    findSalesOrderByUuid: jest.fn(),
    findSalesOrderByNumber: jest.fn(),
    findSalesOrderByQuotationId: jest.fn(),
    listSalesOrdersByCompany: jest.fn(),
    findSalesOrderById: jest.fn(),
    updateSalesOrderLineDelivered: jest.fn(),
    createDelivery: jest.fn(),
    updateDelivery: jest.fn(),
    setDeliveryLineStockMovement: jest.fn(),
    findDeliveryByUuid: jest.fn(),
    findDeliveryByNumber: jest.fn(),
    listDeliveriesByCompany: jest.fn(),
    listDeliveriesBySalesOrder: jest.fn(),
    updateSalesOrderLineInvoiced: jest.fn(),
    createInvoice: jest.fn(),
    updateInvoice: jest.fn(),
    findInvoiceByUuid: jest.fn(),
    findInvoiceById: jest.fn(),
    findInvoiceByNumber: jest.fn(),
    listInvoicesByCompany: jest.fn(),
    listInvoicesBySalesOrder: jest.fn(),
    createCreditNote: jest.fn(),
    updateCreditNote: jest.fn(),
    findCreditNoteByUuid: jest.fn(),
    findCreditNoteByNumber: jest.fn(),
    listCreditNotesByCompany: jest.fn(),
    listCreditNotesByInvoice: jest.fn(),
    createSalesReturn: jest.fn(),
    updateSalesReturn: jest.fn(),
    updateSalesReturnLineInspection: jest.fn(),
    setSalesReturnLineStockMovement: jest.fn(),
    findSalesReturnByUuid: jest.fn(),
    findSalesReturnByNumber: jest.fn(),
    listSalesReturnsByCompany: jest.fn(),
    listSalesReturnsByInvoice: jest.fn(),
    createCollection: jest.fn(),
    updateCollection: jest.fn(),
    addCollectionAllocations: jest.fn(),
    findCollectionByUuid: jest.fn(),
    findCollectionByNumber: jest.fn(),
    listCollectionsByCompany: jest.fn(),
    listCollectionsByCustomer: jest.fn(),
  };
}

export function buildQuotationLine(overrides: Partial<QuotationLine> = {}): QuotationLine {
  const base = new QuotationLine(
    50n,
    "00000000-0000-0000-0000-000000000701",
    1n,
    40n,
    "00000000-0000-0000-0000-000000000500",
    "00000000-0000-0000-0000-000000000300",
    "1000.000000",
    "0.0600",
    false,
    "Steel Bolt M8x40",
    new Date("2027-02-15T00:00:00.000Z"),
    new Date("2027-02-15T00:00:00.000Z"),
    null,
    null,
    null,
  );
  return Object.assign(Object.create(QuotationLine.prototype), base, overrides) as QuotationLine;
}

export function buildQuotation(overrides: Partial<Quotation> = {}): Quotation {
  const base = new Quotation(
    40n,
    "00000000-0000-0000-0000-000000000700",
    1n,
    "00000000-0000-0000-0000-000000000100",
    1n,
    "QTN-2027-001",
    "00000000-0000-0000-0000-000000000900",
    new Date("2027-02-15T00:00:00.000Z"),
    new Date("2027-03-17T00:00:00.000Z"),
    QuotationStatus.Draft,
    1,
    null,
    null,
    [buildQuotationLine()],
    new Date("2027-02-15T00:00:00.000Z"),
    new Date("2027-02-15T00:00:00.000Z"),
    null,
    null,
    null,
  );
  return Object.assign(Object.create(Quotation.prototype), base, overrides) as Quotation;
}

export function buildSalesOrderLine(overrides: Partial<SalesOrderLine> = {}): SalesOrderLine {
  const base = new SalesOrderLine(
    70n,
    "00000000-0000-0000-0000-000000000811",
    1n,
    60n,
    "00000000-0000-0000-0000-000000000500",
    "00000000-0000-0000-0000-000000000600",
    "00000000-0000-0000-0000-000000000300",
    "100.000000",
    "0.000000",
    "0.000000",
    "10.0000",
    false,
    "Steel Bolt M8x40",
    new Date("2027-02-15T00:00:00.000Z"),
    new Date("2027-02-15T00:00:00.000Z"),
    null,
    null,
    null,
  );
  return Object.assign(Object.create(SalesOrderLine.prototype), base, overrides) as SalesOrderLine;
}

export function buildSalesOrder(overrides: Partial<SalesOrder> = {}): SalesOrder {
  const base = new SalesOrder(
    60n,
    "00000000-0000-0000-0000-000000000810",
    1n,
    "00000000-0000-0000-0000-000000000100",
    1n,
    null,
    "SO-2027-001",
    "00000000-0000-0000-0000-000000000900",
    new Date("2027-02-15T00:00:00.000Z"),
    new Date("2027-02-28T00:00:00.000Z"),
    SalesOrderStatus.Draft,
    null,
    [buildSalesOrderLine()],
    new Date("2027-02-15T00:00:00.000Z"),
    new Date("2027-02-15T00:00:00.000Z"),
    null,
    null,
    null,
  );
  return Object.assign(Object.create(SalesOrder.prototype), base, overrides) as SalesOrder;
}

export function buildDeliveryLine(overrides: Partial<DeliveryLine> = {}): DeliveryLine {
  const base = new DeliveryLine(
    90n,
    "00000000-0000-0000-0000-000000000911",
    1n,
    80n,
    70n,
    "00000000-0000-0000-0000-000000000500",
    "00000000-0000-0000-0000-000000000600",
    "60.000000",
    null,
    new Date("2027-02-20T00:00:00.000Z"),
    new Date("2027-02-20T00:00:00.000Z"),
    null,
    null,
    null,
  );
  return Object.assign(Object.create(DeliveryLine.prototype), base, overrides) as DeliveryLine;
}

export function buildDelivery(overrides: Partial<Delivery> = {}): Delivery {
  const base = new Delivery(
    80n,
    "00000000-0000-0000-0000-000000000910",
    1n,
    "00000000-0000-0000-0000-000000000100",
    60n,
    "DLV-2027-001",
    new Date("2027-02-20T00:00:00.000Z"),
    DeliveryStatus.Prepared,
    null,
    null,
    null,
    null,
    [buildDeliveryLine()],
    new Date("2027-02-20T00:00:00.000Z"),
    new Date("2027-02-20T00:00:00.000Z"),
    null,
    null,
    null,
  );
  return Object.assign(Object.create(Delivery.prototype), base, overrides) as Delivery;
}

export function buildInvoiceLine(overrides: Partial<InvoiceLine> = {}): InvoiceLine {
  const base = new InvoiceLine(
    110n,
    "00000000-0000-0000-0000-000000001011",
    1n,
    100n,
    70n,
    "00000000-0000-0000-0000-000000000500",
    "60.000000",
    "10.0000",
    "600.0000",
    "18.0000",
    "108.0000",
    "708.0000",
    "Steel Bolt M8x40",
    new Date("2027-02-20T00:00:00.000Z"),
    new Date("2027-02-20T00:00:00.000Z"),
    null,
    null,
    null,
  );
  return Object.assign(Object.create(InvoiceLine.prototype), base, overrides) as InvoiceLine;
}

export function buildInvoice(overrides: Partial<Invoice> = {}): Invoice {
  const base = new Invoice(
    100n,
    "00000000-0000-0000-0000-000000001010",
    1n,
    "00000000-0000-0000-0000-000000000100",
    1n,
    60n,
    null,
    "INV-2027-001",
    "00000000-0000-0000-0000-000000000900",
    new Date("2027-02-20T00:00:00.000Z"),
    new Date("2027-03-22T00:00:00.000Z"),
    "600.0000",
    "108.0000",
    "708.0000",
    "0.0000",
    "0.0000",
    InvoiceStatus.Draft,
    null,
    null,
    [buildInvoiceLine()],
    new Date("2027-02-20T00:00:00.000Z"),
    new Date("2027-02-20T00:00:00.000Z"),
    null,
    null,
    null,
  );
  return Object.assign(Object.create(Invoice.prototype), base, overrides) as Invoice;
}

export function buildCreditNoteLine(overrides: Partial<CreditNoteLine> = {}): CreditNoteLine {
  const base = new CreditNoteLine(
    130n,
    "00000000-0000-0000-0000-000000001111",
    1n,
    120n,
    110n,
    "00000000-0000-0000-0000-000000000500",
    "10.000000",
    "10.0000",
    "100.0000",
    "18.0000",
    "18.0000",
    "118.0000",
    "Steel Bolt M8x40",
    new Date("2027-02-21T00:00:00.000Z"),
    new Date("2027-02-21T00:00:00.000Z"),
    null,
    null,
    null,
  );
  return Object.assign(Object.create(CreditNoteLine.prototype), base, overrides) as CreditNoteLine;
}

export function buildCreditNote(overrides: Partial<CreditNote> = {}): CreditNote {
  const base = new CreditNote(
    120n,
    "00000000-0000-0000-0000-000000001110",
    1n,
    "00000000-0000-0000-0000-000000000100",
    1n,
    100n,
    null,
    "CRN-2027-001",
    "00000000-0000-0000-0000-000000000900",
    new Date("2027-02-21T00:00:00.000Z"),
    CreditNoteReason.SalesReturn,
    "100.0000",
    "18.0000",
    "118.0000",
    CreditNoteStatus.Draft,
    null,
    null,
    null,
    [buildCreditNoteLine()],
    new Date("2027-02-21T00:00:00.000Z"),
    new Date("2027-02-21T00:00:00.000Z"),
    null,
    null,
    null,
  );
  return Object.assign(Object.create(CreditNote.prototype), base, overrides) as CreditNote;
}

export function buildSalesReturnLine(overrides: Partial<SalesReturnLine> = {}): SalesReturnLine {
  const base = new SalesReturnLine(
    150n,
    "00000000-0000-0000-0000-000000001211",
    1n,
    140n,
    110n,
    "00000000-0000-0000-0000-000000000500",
    "00000000-0000-0000-0000-000000000600",
    "50.000000",
    "0.000000",
    "0.000000",
    null,
    null,
    new Date("2027-02-22T00:00:00.000Z"),
    new Date("2027-02-22T00:00:00.000Z"),
    null,
    null,
    null,
  );
  return Object.assign(Object.create(SalesReturnLine.prototype), base, overrides) as SalesReturnLine;
}

export function buildSalesReturn(overrides: Partial<SalesReturn> = {}): SalesReturn {
  const base = new SalesReturn(
    140n,
    "00000000-0000-0000-0000-000000001210",
    1n,
    "00000000-0000-0000-0000-000000000100",
    1n,
    100n,
    "00000000-0000-0000-0000-000000000600",
    "RMA-2027-001",
    new Date("2027-02-22T00:00:00.000Z"),
    SalesReturnStatus.Requested,
    null,
    null,
    null,
    null,
    null,
    "Defective batch",
    null,
    [buildSalesReturnLine()],
    new Date("2027-02-22T00:00:00.000Z"),
    new Date("2027-02-22T00:00:00.000Z"),
    null,
    null,
    null,
  );
  return Object.assign(Object.create(SalesReturn.prototype), base, overrides) as SalesReturn;
}

export function buildCollectionAllocation(overrides: Partial<CollectionAllocation> = {}): CollectionAllocation {
  const base = new CollectionAllocation(
    170n,
    "00000000-0000-0000-0000-000000001311",
    1n,
    160n,
    100n,
    "42.4800",
    new Date("2027-02-25T00:00:00.000Z"),
    new Date("2027-02-25T00:00:00.000Z"),
    new Date("2027-02-25T00:00:00.000Z"),
    null,
    null,
    null,
  );
  return Object.assign(Object.create(CollectionAllocation.prototype), base, overrides) as CollectionAllocation;
}

export function buildCollection(overrides: Partial<Collection> = {}): Collection {
  const base = new Collection(
    160n,
    "00000000-0000-0000-0000-000000001310",
    1n,
    "00000000-0000-0000-0000-000000000100",
    1n,
    "COL-2027-001",
    "00000000-0000-0000-0000-000000000900",
    new Date("2027-02-25T00:00:00.000Z"),
    PaymentMethod.BankTransfer,
    "42.4800",
    "42.4800",
    "0.0000",
    "NEFT-98765",
    null,
    "00000000-0000-0000-0000-000000000aaa",
    null,
    [buildCollectionAllocation()],
    new Date("2027-02-25T00:00:00.000Z"),
    new Date("2027-02-25T00:00:00.000Z"),
    null,
    null,
    null,
  );
  return Object.assign(Object.create(Collection.prototype), base, overrides) as Collection;
}
