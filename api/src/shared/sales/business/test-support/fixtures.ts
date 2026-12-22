// Shared test fixtures/fakes for Business-layer unit tests
// (05_CODING_STANDARDS.md Ch.10.6 — a unit test constructs a fake `deps`
// object directly, no mocking framework/container required). Not a
// `.service.ts` file itself, so it carries no use-case naming suffix.
import type { IInventoryProductPricingContract } from "../../../inventory/module.manifest";
import type { IOrganizationCompanyTimeZoneContract } from "../../../organization/module.manifest";
import type { IAuthorizationPermissionCheckContract } from "../../../authorization/module.manifest";
import { Customer } from "../../domain/entities/customer.entity";
import { PriceList } from "../../domain/entities/price-list.entity";
import { PriceListLine } from "../../domain/entities/price-list-line.entity";
import { CustomerStatus } from "../../domain/enums/customer-status.enum";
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
    organizationCompanyTimeZone,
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
  };
}
