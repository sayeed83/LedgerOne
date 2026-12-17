// Repository layer for the Sales module — persistence only. No
// duplicate-name detection, no credit-limit/outstanding-balance validation
// (CUS-002), no status-transition rule (Ch.45.5), no HTTP concerns
// (05_CODING_STANDARDS.md Ch.14.4), and no Price List rule (PRC-001–PRC-007,
// Business-layer concerns). `customers`, `price_lists` and
// `price_list_lines` are tenant-owned (MT-001) — every query below asserts
// `tenantId` explicitly. Only this folder (and the shared Prisma client
// module itself) may import the Prisma client, per Ch.9.5.
import { randomUUID } from "crypto";
import { prisma, PrismaTransactionClient } from "../../../database/client";
import {
  Customer as CustomerModel,
  CustomerStatus as PrismaCustomerStatus,
  PriceList as PriceListModel,
  PriceListLine as PriceListLineModel,
} from "../../../database/generated/client";
import { Customer, CreateCustomerProps, UpdateCustomerProps } from "../domain/entities/customer.entity";
import { PriceList, CreatePriceListProps, UpdatePriceListProps } from "../domain/entities/price-list.entity";
import {
  PriceListLine,
  CreatePriceListLineProps,
  UpdatePriceListLineProps,
} from "../domain/entities/price-list-line.entity";
import { CustomerStatus } from "../domain/enums/customer-status.enum";
import { CustomerNotFoundError, PriceListLineNotFoundError, PriceListNotFoundError } from "../domain/errors/sales.errors";
import { ISalesRepository, RepositoryTransaction } from "../domain/interfaces/sales-repository.interface";

function newUuid(): string {
  return randomUUID();
}

/// `.toFixed()` (not `.toString()`) guarantees plain fixed-point decimal
/// notation, never exponential notation, mirroring Inventory's own
/// `toReorderLevelDomain`'s `reorderLevel`/`reorderQuantity` mapping — kept
/// as a plain string here since a cross-module Domain import is
/// architecturally forbidden at this layer (see unit.entity.ts's own header
/// comment, inventory module).
function toCustomerDomain(row: CustomerModel): Customer {
  return new Customer(
    row.id,
    row.uuid,
    row.tenantId,
    row.companyUuid,
    row.name,
    row.addressLine1,
    row.addressLine2,
    row.city,
    row.region,
    row.postalCode,
    row.countryCode,
    row.creditLimit.toFixed(),
    row.paymentTerms,
    row.status as unknown as CustomerStatus,
    row.priceListId,
    row.createdAt,
    row.updatedAt,
    row.createdBy,
    row.updatedBy,
    row.deletedAt,
  );
}

function toPriceListDomain(row: PriceListModel): PriceList {
  return new PriceList(
    row.id,
    row.uuid,
    row.tenantId,
    row.companyUuid,
    row.name,
    row.currencyUuid,
    row.createdAt,
    row.updatedAt,
    row.createdBy,
    row.updatedBy,
    row.deletedAt,
  );
}

/// `price`/`minimumQuantity` use `.toFixed()` for plain fixed-point decimal notation, mirroring `toCustomerDomain`'s `creditLimit` mapping.
function toPriceListLineDomain(row: PriceListLineModel): PriceListLine {
  return new PriceListLine(
    row.id,
    row.uuid,
    row.tenantId,
    row.priceListId,
    row.productUuid,
    row.price.toFixed(),
    row.minimumQuantity.toFixed(),
    row.effectiveStartDate,
    row.effectiveEndDate,
    row.createdAt,
    row.updatedAt,
    row.createdBy,
    row.updatedBy,
    row.deletedAt,
  );
}

export class PrismaSalesRepository implements ISalesRepository {
  private client(tx?: RepositoryTransaction): PrismaTransactionClient | typeof prisma {
    return (tx as PrismaTransactionClient | undefined) ?? prisma;
  }

  // Customer is tenant-owned (06_DATABASE_STANDARDS.md MT-001) — every query
  // below asserts `tenantId` explicitly and independently, never trusting a
  // previously-resolved row (MT-002, Ch.6.4's worked example). `id` is never
  // accepted from outside this file (PK-003) — mutations key on
  // `(tenantId, uuid)`. `companyUuid` is a cross-module reference (FK-002) —
  // not validated for existence here (a future Business-layer concern,
  // mirroring Product's/Unit's own handling of `companyUuid`).

  async createCustomer(tenantId: bigint, props: CreateCustomerProps, tx?: RepositoryTransaction): Promise<Customer> {
    const row = await this.client(tx).customer.create({
      data: {
        uuid: newUuid(),
        tenantId,
        companyUuid: props.companyUuid,
        name: props.name,
        addressLine1: props.addressLine1 ?? null,
        addressLine2: props.addressLine2 ?? null,
        city: props.city ?? null,
        region: props.region ?? null,
        postalCode: props.postalCode ?? null,
        countryCode: props.countryCode ?? null,
        creditLimit: props.creditLimit ?? undefined,
        paymentTerms: props.paymentTerms ?? null,
        status: props.status ? (props.status as unknown as PrismaCustomerStatus) : undefined,
        createdBy: props.createdBy ?? null,
      },
    });
    return toCustomerDomain(row);
  }

  async updateCustomer(
    tenantId: bigint,
    uuid: string,
    props: UpdateCustomerProps,
    tx?: RepositoryTransaction,
  ): Promise<Customer> {
    const client = this.client(tx);
    const { count } = await client.customer.updateMany({
      where: { tenantId, uuid, deletedAt: null },
      data: {
        name: props.name,
        addressLine1: props.addressLine1,
        addressLine2: props.addressLine2,
        city: props.city,
        region: props.region,
        postalCode: props.postalCode,
        countryCode: props.countryCode,
        creditLimit: props.creditLimit,
        paymentTerms: props.paymentTerms,
        status: props.status ? (props.status as unknown as PrismaCustomerStatus) : undefined,
        priceListId: props.priceListId,
        updatedBy: props.updatedBy ?? undefined,
      },
    });
    if (count === 0) {
      throw new CustomerNotFoundError(uuid);
    }
    const row = await client.customer.findFirst({ where: { tenantId, uuid } });
    return toCustomerDomain(row as CustomerModel);
  }

  async findCustomerByUuid(tenantId: bigint, uuid: string): Promise<Customer | null> {
    const row = await prisma.customer.findFirst({
      where: { tenantId, uuid, deletedAt: null },
    });
    return row ? toCustomerDomain(row) : null;
  }

  async findCustomerByName(tenantId: bigint, companyUuid: string, name: string): Promise<Customer | null> {
    const row = await prisma.customer.findFirst({
      where: { tenantId, companyUuid, name, deletedAt: null },
    });
    return row ? toCustomerDomain(row) : null;
  }

  async listCustomersByCompany(tenantId: bigint, companyUuid: string): Promise<Customer[]> {
    const rows = await prisma.customer.findMany({
      where: { tenantId, companyUuid, deletedAt: null },
      orderBy: { name: "asc" },
    });
    return rows.map(toCustomerDomain);
  }

  async listCustomers(tenantId: bigint): Promise<Customer[]> {
    const rows = await prisma.customer.findMany({
      where: { tenantId, deletedAt: null },
      orderBy: { name: "asc" },
    });
    return rows.map(toCustomerDomain);
  }

  // Price List (Ch.46) is tenant-owned (MT-001) — every query below asserts
  // `tenantId` explicitly and independently (MT-002), mirroring Customer
  // above. `companyUuid`/`currencyUuid` are cross-module references
  // (FK-002) — not validated for existence here (Business-layer concern).

  async createPriceList(tenantId: bigint, props: CreatePriceListProps, tx?: RepositoryTransaction): Promise<PriceList> {
    const row = await this.client(tx).priceList.create({
      data: {
        uuid: newUuid(),
        tenantId,
        companyUuid: props.companyUuid,
        name: props.name,
        currencyUuid: props.currencyUuid,
        createdBy: props.createdBy ?? null,
      },
    });
    return toPriceListDomain(row);
  }

  async updatePriceList(
    tenantId: bigint,
    uuid: string,
    props: UpdatePriceListProps,
    tx?: RepositoryTransaction,
  ): Promise<PriceList> {
    const client = this.client(tx);
    const { count } = await client.priceList.updateMany({
      where: { tenantId, uuid, deletedAt: null },
      data: {
        name: props.name,
        currencyUuid: props.currencyUuid,
        updatedBy: props.updatedBy ?? undefined,
      },
    });
    if (count === 0) {
      throw new PriceListNotFoundError(uuid);
    }
    const row = await client.priceList.findFirst({ where: { tenantId, uuid } });
    return toPriceListDomain(row as PriceListModel);
  }

  async findPriceListByUuid(tenantId: bigint, uuid: string): Promise<PriceList | null> {
    const row = await prisma.priceList.findFirst({
      where: { tenantId, uuid, deletedAt: null },
    });
    return row ? toPriceListDomain(row) : null;
  }

  async findPriceListByName(tenantId: bigint, companyUuid: string, name: string): Promise<PriceList | null> {
    const row = await prisma.priceList.findFirst({
      where: { tenantId, companyUuid, name, deletedAt: null },
    });
    return row ? toPriceListDomain(row) : null;
  }

  async listPriceListsByCompany(tenantId: bigint, companyUuid: string): Promise<PriceList[]> {
    const rows = await prisma.priceList.findMany({
      where: { tenantId, companyUuid, deletedAt: null },
      orderBy: { name: "asc" },
    });
    return rows.map(toPriceListDomain);
  }

  // Price List Line (Ch.46.3) — tenant-scoped exactly like Price List above.
  // `priceListId` is the parent's internal `id`, resolved by the caller
  // first (mirroring `addJournalEntryLine`); `productUuid` is a cross-module
  // reference (FK-002), not validated for existence here.

  async addPriceListLine(
    tenantId: bigint,
    priceListId: bigint,
    props: CreatePriceListLineProps,
    tx?: RepositoryTransaction,
  ): Promise<PriceListLine> {
    const row = await this.client(tx).priceListLine.create({
      data: {
        uuid: newUuid(),
        tenantId,
        priceListId,
        productUuid: props.productUuid,
        price: props.price,
        minimumQuantity: props.minimumQuantity,
        effectiveStartDate: props.effectiveStartDate,
        effectiveEndDate: props.effectiveEndDate ?? null,
        createdBy: props.createdBy ?? null,
      },
    });
    return toPriceListLineDomain(row);
  }

  async updatePriceListLine(
    tenantId: bigint,
    uuid: string,
    props: UpdatePriceListLineProps,
    tx?: RepositoryTransaction,
  ): Promise<PriceListLine> {
    const client = this.client(tx);
    const { count } = await client.priceListLine.updateMany({
      where: { tenantId, uuid, deletedAt: null },
      data: {
        productUuid: props.productUuid,
        price: props.price,
        minimumQuantity: props.minimumQuantity,
        effectiveStartDate: props.effectiveStartDate,
        effectiveEndDate: props.effectiveEndDate,
        updatedBy: props.updatedBy ?? undefined,
      },
    });
    if (count === 0) {
      throw new PriceListLineNotFoundError(uuid);
    }
    const row = await client.priceListLine.findFirst({ where: { tenantId, uuid } });
    return toPriceListLineDomain(row as PriceListLineModel);
  }

  async removePriceListLine(tenantId: bigint, uuid: string, tx?: RepositoryTransaction): Promise<void> {
    const client = this.client(tx);
    const { count } = await client.priceListLine.updateMany({
      where: { tenantId, uuid, deletedAt: null },
      data: { deletedAt: new Date() },
    });
    if (count === 0) {
      throw new PriceListLineNotFoundError(uuid);
    }
  }

  async findPriceListLineByUuid(tenantId: bigint, uuid: string): Promise<PriceListLine | null> {
    const row = await prisma.priceListLine.findFirst({
      where: { tenantId, uuid, deletedAt: null },
    });
    return row ? toPriceListLineDomain(row) : null;
  }

  async listPriceListLines(tenantId: bigint, priceListId: bigint, productUuid?: string): Promise<PriceListLine[]> {
    const rows = await prisma.priceListLine.findMany({
      where: { tenantId, priceListId, productUuid, deletedAt: null },
      orderBy: [{ effectiveStartDate: "desc" }, { minimumQuantity: "asc" }],
    });
    return rows.map(toPriceListLineDomain);
  }
}
