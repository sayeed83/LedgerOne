// Repository interface, owned by the Domain layer per 03_ARCHITECTURE.md
// Decision 5.7.2 — the Repository layer provides the implementation, never
// the contract. Every method is persistence-only (05_CODING_STANDARDS.md
// Ch.14.4): no duplicate-name detection, no credit-limit/outstanding-balance
// validation (CUS-002), no status-transition rule (Ch.45.5), no Business
// Location (Ch.9) integration, and no Price List rule (PRC-001–PRC-007:
// overlap, price resolution, base-Unit/Company checks, Currency lock,
// no-backdating/immutability) — all Business-layer concerns for a later
// milestone. Find methods return `null`, never throw, when nothing matches
// (05_CODING_STANDARDS.md Ch.8.5/Ch.14).
//
// Customer (Ch.45) is tenant-owned (06_DATABASE_STANDARDS.md MT-001, no
// convenience exceptions) — every method takes `tenantId` explicitly and
// re-asserts it in its own query, never relying on a previously-resolved
// row's identity (MT-002, Ch.6.4's worked example). `companyUuid` is a
// cross-module reference (FK-002) to Organization's `companies.uuid` —
// looked up/filtered by `uuid`, never a numeric id from another module's
// schema, mirroring Inventory's own `companyUuid` reference into
// Organization. `listCustomersByCompany` is scoped to a single Company;
// `listCustomers` returns every Customer for the Tenant, across every
// Company, mirroring `listWarehousesByBranch`/`listWarehousesByTenant`'s
// own narrowed-vs-tenant-wide listing shape (inventory module).
//
// Price List / Price List Line (Ch.46) follow the same tenant-scoping.
// Price List mirrors Customer's own create/update/find/list-by-Company
// shape; no remove method exists, since retiring or deactivating a whole
// Price List is out of Ch.46's scope (Ch.46.4). Price List Line mirrors
// Journal Entry Line's add/remove shape (accounting module): the parent's
// internal `priceListId` is resolved by the caller via
// `findPriceListByUuid` first, and removal is a soft delete (SD-001).
// `listPriceListLines` mirrors `listTaxRules`'s optional narrowing and
// effective-date ordering (accounting module) — PRC-001's overlap check,
// PRC-002/PRC-003's price resolution, and PRC-006's "has at least one line"
// Currency lock are all decided by the Business layer from its result.
import { Customer, CreateCustomerProps, UpdateCustomerProps } from "../entities/customer.entity";
import { PriceList, CreatePriceListProps, UpdatePriceListProps } from "../entities/price-list.entity";
import {
  PriceListLine,
  CreatePriceListLineProps,
  UpdatePriceListLineProps,
} from "../entities/price-list-line.entity";
import { Quotation, CreateQuotationProps, UpdateQuotationProps } from "../entities/quotation.entity";
import { CreateQuotationLineProps } from "../entities/quotation-line.entity";
import { SalesOrder, CreateSalesOrderProps, UpdateSalesOrderProps } from "../entities/sales-order.entity";
import { CreateSalesOrderLineProps } from "../entities/sales-order-line.entity";
import { Delivery, CreateDeliveryProps, UpdateDeliveryProps } from "../entities/delivery.entity";
import { CreateDeliveryLineProps } from "../entities/delivery-line.entity";
import { Invoice, CreateInvoiceProps, UpdateInvoiceProps } from "../entities/invoice.entity";
import { CreateInvoiceLineProps } from "../entities/invoice-line.entity";
import { CreditNote, CreateCreditNoteProps, UpdateCreditNoteProps } from "../entities/credit-note.entity";
import { CreateCreditNoteLineProps } from "../entities/credit-note-line.entity";
import { SalesReturn, CreateSalesReturnProps, UpdateSalesReturnProps } from "../entities/sales-return.entity";
import { CreateSalesReturnLineProps } from "../entities/sales-return-line.entity";
import { Collection, CreateCollectionProps, UpdateCollectionProps } from "../entities/collection.entity";
import { CreateCollectionAllocationProps } from "../entities/collection-allocation.entity";

/**
 * Opaque handle for an in-flight transaction, supplied by the Business
 * layer's `$transaction` callback (03_ARCHITECTURE.md Decision 5.7.3 —
 * transactions are opened only at the Business layer) and passed through
 * unmodified. Kept as `unknown` rather than a Prisma-specific type so this
 * Domain-owned interface stays free of ORM types (Ch.5.3.4); the Repository
 * implementation casts it back to Prisma's transaction client internally.
 */
export type RepositoryTransaction = unknown;

export interface ISalesRepository {
  createCustomer(tenantId: bigint, props: CreateCustomerProps, tx?: RepositoryTransaction): Promise<Customer>;
  updateCustomer(
    tenantId: bigint,
    uuid: string,
    props: UpdateCustomerProps,
    tx?: RepositoryTransaction,
  ): Promise<Customer>;
  findCustomerByUuid(tenantId: bigint, uuid: string): Promise<Customer | null>;
  /** CUS-001's own name-uniqueness-within-Company natural key, mirroring `findProductByName`'s identical shape (inventory module). */
  findCustomerByName(tenantId: bigint, companyUuid: string, name: string): Promise<Customer | null>;
  /** Every Customer belonging to a single Company. */
  listCustomersByCompany(tenantId: bigint, companyUuid: string): Promise<Customer[]>;
  /** Every Customer for the Tenant, across every Company. */
  listCustomers(tenantId: bigint): Promise<Customer[]>;

  createPriceList(tenantId: bigint, props: CreatePriceListProps, tx?: RepositoryTransaction): Promise<PriceList>;
  /** Revises `name`/`currencyUuid`. PRC-006 (Currency locked once the Price List has a line) is a Business-layer concern, not enforced here. */
  updatePriceList(
    tenantId: bigint,
    uuid: string,
    props: UpdatePriceListProps,
    tx?: RepositoryTransaction,
  ): Promise<PriceList>;
  findPriceListByUuid(tenantId: bigint, uuid: string): Promise<PriceList | null>;
  /** Ch.46.8's name-uniqueness-within-Company natural key, mirroring `findCustomerByName`. */
  findPriceListByName(tenantId: bigint, companyUuid: string, name: string): Promise<PriceList | null>;
  /** Every Price List belonging to a single Company (PRC-004). */
  listPriceListsByCompany(tenantId: bigint, companyUuid: string): Promise<PriceList[]>;

  /** Adds a line to an already-created Price List. `priceListId` is the parent's internal `id`, resolved by the caller via `findPriceListByUuid` first. */
  addPriceListLine(
    tenantId: bigint,
    priceListId: bigint,
    props: CreatePriceListLineProps,
    tx?: RepositoryTransaction,
  ): Promise<PriceListLine>;
  /** Revises a line's fields. Which fields may change — all of them for a future-dated line, only `effectiveEndDate` once effective (PRC-007) — is a Business-layer concern, not enforced here. */
  updatePriceListLine(
    tenantId: bigint,
    uuid: string,
    props: UpdatePriceListLineProps,
    tx?: RepositoryTransaction,
  ): Promise<PriceListLine>;
  /** Removes (soft-deletes) a line. Restricting this to future-dated lines (PRC-007) is a Business-layer concern. */
  removePriceListLine(tenantId: bigint, uuid: string, tx?: RepositoryTransaction): Promise<void>;
  findPriceListLineByUuid(tenantId: bigint, uuid: string): Promise<PriceListLine | null>;
  /** Every (non-deleted) line of a single Price List, optionally narrowed to a single Product (FK-002 `productUuid`). Ordered by `effectiveStartDate` descending, then `minimumQuantity` ascending — overlap detection (PRC-001), price/tier resolution (PRC-002/PRC-003), and the Currency lock (PRC-006) are all Business-layer decisions made from this result. */
  listPriceListLines(tenantId: bigint, priceListId: bigint, productUuid?: string): Promise<PriceListLine[]>;

  createQuotation(
    tenantId: bigint,
    props: CreateQuotationProps,
    lines: CreateQuotationLineProps[],
    tx?: RepositoryTransaction,
  ): Promise<Quotation>;
  updateQuotation(
    tenantId: bigint,
    uuid: string,
    props: UpdateQuotationProps,
    lines?: CreateQuotationLineProps[],
    tx?: RepositoryTransaction,
  ): Promise<Quotation>;
  findQuotationByUuid(tenantId: bigint, uuid: string): Promise<Quotation | null>;
  findQuotationByNumber(tenantId: bigint, companyUuid: string, quotationNumber: string): Promise<Quotation | null>;
  listQuotationsByCompany(tenantId: bigint, companyUuid: string): Promise<Quotation[]>;

  createSalesOrder(
    tenantId: bigint,
    props: CreateSalesOrderProps,
    lines: CreateSalesOrderLineProps[],
    tx?: RepositoryTransaction,
  ): Promise<SalesOrder>;
  updateSalesOrder(
    tenantId: bigint,
    uuid: string,
    props: UpdateSalesOrderProps,
    lines?: CreateSalesOrderLineProps[],
    tx?: RepositoryTransaction,
  ): Promise<SalesOrder>;
  findSalesOrderByUuid(tenantId: bigint, uuid: string): Promise<SalesOrder | null>;
  findSalesOrderByNumber(tenantId: bigint, companyUuid: string, orderNumber: string): Promise<SalesOrder | null>;
  findSalesOrderByQuotationId(tenantId: bigint, quotationId: bigint): Promise<SalesOrder | null>;
  listSalesOrdersByCompany(tenantId: bigint, companyUuid: string): Promise<SalesOrder[]>;
  updateSalesOrderLineDelivered(
    tenantId: bigint,
    salesOrderLineId: bigint,
    quantityDelivered: string,
    tx?: RepositoryTransaction,
  ): Promise<void>;

  createDelivery(
    tenantId: bigint,
    props: CreateDeliveryProps,
    lines: CreateDeliveryLineProps[],
    tx?: RepositoryTransaction,
  ): Promise<Delivery>;
  updateDelivery(
    tenantId: bigint,
    uuid: string,
    props: UpdateDeliveryProps,
    tx?: RepositoryTransaction,
  ): Promise<Delivery>;
  setDeliveryLineStockMovement(
    tenantId: bigint,
    deliveryLineUuid: string,
    stockMovementUuid: string,
    tx?: RepositoryTransaction,
  ): Promise<void>;
  findDeliveryByUuid(tenantId: bigint, uuid: string): Promise<Delivery | null>;
  findDeliveryByNumber(tenantId: bigint, companyUuid: string, deliveryNumber: string): Promise<Delivery | null>;
  listDeliveriesByCompany(tenantId: bigint, companyUuid: string): Promise<Delivery[]>;
  listDeliveriesBySalesOrder(tenantId: bigint, salesOrderId: bigint): Promise<Delivery[]>;
  findSalesOrderById(tenantId: bigint, id: bigint): Promise<SalesOrder | null>;
  updateSalesOrderLineInvoiced(
    tenantId: bigint,
    salesOrderLineId: bigint,
    quantityInvoiced: string,
    tx?: RepositoryTransaction,
  ): Promise<void>;

  createInvoice(
    tenantId: bigint,
    props: CreateInvoiceProps,
    lines: CreateInvoiceLineProps[],
    tx?: RepositoryTransaction,
  ): Promise<Invoice>;
  updateInvoice(
    tenantId: bigint,
    uuid: string,
    props: UpdateInvoiceProps,
    tx?: RepositoryTransaction,
  ): Promise<Invoice>;
  findInvoiceByUuid(tenantId: bigint, uuid: string): Promise<Invoice | null>;
  findInvoiceById(tenantId: bigint, id: bigint): Promise<Invoice | null>;
  findInvoiceByNumber(tenantId: bigint, companyUuid: string, invoiceNumber: string): Promise<Invoice | null>;
  listInvoicesByCompany(tenantId: bigint, companyUuid: string): Promise<Invoice[]>;
  listInvoicesBySalesOrder(tenantId: bigint, salesOrderId: bigint): Promise<Invoice[]>;

  createCreditNote(
    tenantId: bigint,
    props: CreateCreditNoteProps,
    lines: CreateCreditNoteLineProps[],
    tx?: RepositoryTransaction,
  ): Promise<CreditNote>;
  updateCreditNote(
    tenantId: bigint,
    uuid: string,
    props: UpdateCreditNoteProps,
    tx?: RepositoryTransaction,
  ): Promise<CreditNote>;
  findCreditNoteByUuid(tenantId: bigint, uuid: string): Promise<CreditNote | null>;
  findCreditNoteByNumber(tenantId: bigint, companyUuid: string, creditNoteNumber: string): Promise<CreditNote | null>;
  listCreditNotesByCompany(tenantId: bigint, companyUuid: string): Promise<CreditNote[]>;
  listCreditNotesByInvoice(tenantId: bigint, invoiceId: bigint): Promise<CreditNote[]>;

  createSalesReturn(
    tenantId: bigint,
    props: CreateSalesReturnProps,
    lines: CreateSalesReturnLineProps[],
    tx?: RepositoryTransaction,
  ): Promise<SalesReturn>;
  updateSalesReturn(
    tenantId: bigint,
    uuid: string,
    props: UpdateSalesReturnProps,
    tx?: RepositoryTransaction,
  ): Promise<SalesReturn>;
  updateSalesReturnLineInspection(
    tenantId: bigint,
    salesReturnLineUuid: string,
    quantityResalable: string,
    quantityDamaged: string,
    inspectionNotes: string | null,
    tx?: RepositoryTransaction,
  ): Promise<void>;
  setSalesReturnLineStockMovement(
    tenantId: bigint,
    salesReturnLineUuid: string,
    stockMovementUuid: string,
    tx?: RepositoryTransaction,
  ): Promise<void>;
  findSalesReturnByUuid(tenantId: bigint, uuid: string): Promise<SalesReturn | null>;
  findSalesReturnByNumber(tenantId: bigint, companyUuid: string, returnNumber: string): Promise<SalesReturn | null>;
  listSalesReturnsByCompany(tenantId: bigint, companyUuid: string): Promise<SalesReturn[]>;
  listSalesReturnsByInvoice(tenantId: bigint, invoiceId: bigint): Promise<SalesReturn[]>;

  createCollection(
    tenantId: bigint,
    props: CreateCollectionProps,
    allocations: CreateCollectionAllocationProps[],
    tx?: RepositoryTransaction,
  ): Promise<Collection>;
  updateCollection(
    tenantId: bigint,
    uuid: string,
    props: UpdateCollectionProps,
    tx?: RepositoryTransaction,
  ): Promise<Collection>;
  addCollectionAllocations(
    tenantId: bigint,
    collectionId: bigint,
    allocations: CreateCollectionAllocationProps[],
    tx?: RepositoryTransaction,
  ): Promise<void>;
  findCollectionByUuid(tenantId: bigint, uuid: string): Promise<Collection | null>;
  findCollectionByNumber(tenantId: bigint, companyUuid: string, collectionNumber: string): Promise<Collection | null>;
  listCollectionsByCompany(tenantId: bigint, companyUuid: string): Promise<Collection[]>;
  listCollectionsByCustomer(tenantId: bigint, customerId: bigint): Promise<Collection[]>;
}
