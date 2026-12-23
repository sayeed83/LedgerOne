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
  Quotation as QuotationModel,
  QuotationLine as QuotationLineModel,
  QuotationStatus as PrismaQuotationStatus,
  SalesOrder as SalesOrderModel,
  SalesOrderLine as SalesOrderLineModel,
  SalesOrderStatus as PrismaSalesOrderStatus,
  Delivery as DeliveryModel,
  DeliveryLine as DeliveryLineModel,
  DeliveryStatus as PrismaDeliveryStatus,
  Invoice as InvoiceModel,
  InvoiceLine as InvoiceLineModel,
  InvoiceStatus as PrismaInvoiceStatus,
  CreditNote as CreditNoteModel,
  CreditNoteLine as CreditNoteLineModel,
  CreditNoteStatus as PrismaCreditNoteStatus,
  CreditNoteReason as PrismaCreditNoteReason,
  SalesReturn as SalesReturnModel,
  SalesReturnLine as SalesReturnLineModel,
  SalesReturnStatus as PrismaSalesReturnStatus,
  Collection as CollectionModel,
  CollectionAllocation as CollectionAllocationModel,
  PaymentMethod as PrismaPaymentMethod,
} from "../../../database/generated/client";
import { Customer, CreateCustomerProps, UpdateCustomerProps } from "../domain/entities/customer.entity";
import { PriceList, CreatePriceListProps, UpdatePriceListProps } from "../domain/entities/price-list.entity";
import {
  PriceListLine,
  CreatePriceListLineProps,
  UpdatePriceListLineProps,
} from "../domain/entities/price-list-line.entity";
import { Quotation, CreateQuotationProps, UpdateQuotationProps } from "../domain/entities/quotation.entity";
import { QuotationLine, CreateQuotationLineProps } from "../domain/entities/quotation-line.entity";
import { SalesOrder, CreateSalesOrderProps, UpdateSalesOrderProps } from "../domain/entities/sales-order.entity";
import { SalesOrderLine, CreateSalesOrderLineProps } from "../domain/entities/sales-order-line.entity";
import { Delivery, CreateDeliveryProps, UpdateDeliveryProps } from "../domain/entities/delivery.entity";
import { DeliveryLine, CreateDeliveryLineProps } from "../domain/entities/delivery-line.entity";
import { Invoice, CreateInvoiceProps, UpdateInvoiceProps } from "../domain/entities/invoice.entity";
import { InvoiceLine, CreateInvoiceLineProps } from "../domain/entities/invoice-line.entity";
import { CreditNote, CreateCreditNoteProps, UpdateCreditNoteProps } from "../domain/entities/credit-note.entity";
import { CreditNoteLine, CreateCreditNoteLineProps } from "../domain/entities/credit-note-line.entity";
import { SalesReturn, CreateSalesReturnProps, UpdateSalesReturnProps } from "../domain/entities/sales-return.entity";
import { SalesReturnLine, CreateSalesReturnLineProps } from "../domain/entities/sales-return-line.entity";
import { Collection, CreateCollectionProps, UpdateCollectionProps } from "../domain/entities/collection.entity";
import { CollectionAllocation, CreateCollectionAllocationProps } from "../domain/entities/collection-allocation.entity";
import { CustomerStatus } from "../domain/enums/customer-status.enum";
import { QuotationStatus } from "../domain/enums/quotation-status.enum";
import { SalesOrderStatus } from "../domain/enums/sales-order-status.enum";
import { DeliveryStatus } from "../domain/enums/delivery-status.enum";
import { InvoiceStatus } from "../domain/enums/invoice-status.enum";
import { CreditNoteStatus } from "../domain/enums/credit-note-status.enum";
import { CreditNoteReason } from "../domain/enums/credit-note-reason.enum";
import { SalesReturnStatus } from "../domain/enums/sales-return-status.enum";
import { PaymentMethod } from "../domain/enums/payment-method.enum";
import {
  CollectionNotFoundError,
  CreditNoteNotFoundError,
  CustomerNotFoundError,
  SalesReturnNotFoundError,
  DeliveryNotFoundError,
  InvoiceNotFoundError,
  PriceListLineNotFoundError,
  PriceListNotFoundError,
  QuotationNotFoundError,
  SalesOrderNotFoundError,
} from "../domain/errors/sales.errors";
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

function toQuotationLineDomain(row: QuotationLineModel): QuotationLine {
  return new QuotationLine(
    row.id,
    row.uuid,
    row.tenantId,
    row.quotationId,
    row.productUuid,
    row.priceListUuid,
    row.quantity.toFixed(),
    row.unitPrice.toFixed(),
    row.isManualPrice,
    row.description,
    row.createdAt,
    row.updatedAt,
    row.createdBy,
    row.updatedBy,
    row.deletedAt,
  );
}

function toQuotationDomain(row: QuotationModel & { lines: QuotationLineModel[] }): Quotation {
  return new Quotation(
    row.id,
    row.uuid,
    row.tenantId,
    row.companyUuid,
    row.customerId,
    row.quotationNumber,
    row.currencyUuid,
    row.quotationDate,
    row.validUntil,
    row.status as unknown as QuotationStatus,
    row.revisionNumber,
    row.previousQuotationId,
    row.notes,
    row.lines.map(toQuotationLineDomain),
    row.createdAt,
    row.updatedAt,
    row.createdBy,
    row.updatedBy,
    row.deletedAt,
  );
}

function toSalesOrderLineDomain(row: SalesOrderLineModel): SalesOrderLine {
  return new SalesOrderLine(
    row.id,
    row.uuid,
    row.tenantId,
    row.salesOrderId,
    row.productUuid,
    row.warehouseUuid,
    row.priceListUuid,
    row.quantityOrdered.toFixed(),
    row.quantityDelivered.toFixed(),
    row.quantityInvoiced.toFixed(),
    row.unitPrice.toFixed(),
    row.isManualPrice,
    row.description,
    row.createdAt,
    row.updatedAt,
    row.createdBy,
    row.updatedBy,
    row.deletedAt,
  );
}

function toSalesOrderDomain(row: SalesOrderModel & { lines: SalesOrderLineModel[] }): SalesOrder {
  return new SalesOrder(
    row.id,
    row.uuid,
    row.tenantId,
    row.companyUuid,
    row.customerId,
    row.quotationId,
    row.orderNumber,
    row.currencyUuid,
    row.orderDate,
    row.requestedDeliveryDate,
    row.status as unknown as SalesOrderStatus,
    row.notes,
    row.lines.map(toSalesOrderLineDomain),
    row.createdAt,
    row.updatedAt,
    row.createdBy,
    row.updatedBy,
    row.deletedAt,
  );
}

function toDeliveryLineDomain(row: DeliveryLineModel): DeliveryLine {
  return new DeliveryLine(
    row.id,
    row.uuid,
    row.tenantId,
    row.deliveryId,
    row.salesOrderLineId,
    row.productUuid,
    row.warehouseUuid,
    row.quantity.toFixed(),
    row.stockMovementUuid,
    row.createdAt,
    row.updatedAt,
    row.createdBy,
    row.updatedBy,
    row.deletedAt,
  );
}

function toDeliveryDomain(row: DeliveryModel & { lines: DeliveryLineModel[] }): Delivery {
  return new Delivery(
    row.id,
    row.uuid,
    row.tenantId,
    row.companyUuid,
    row.salesOrderId,
    row.deliveryNumber,
    row.deliveryDate,
    row.status as unknown as DeliveryStatus,
    row.shippingAddress,
    row.carrierName,
    row.trackingNumber,
    row.notes,
    row.lines.map(toDeliveryLineDomain),
    row.createdAt,
    row.updatedAt,
    row.createdBy,
    row.updatedBy,
    row.deletedAt,
  );
}

function toInvoiceLineDomain(row: InvoiceLineModel): InvoiceLine {
  return new InvoiceLine(
    row.id,
    row.uuid,
    row.tenantId,
    row.invoiceId,
    row.salesOrderLineId,
    row.productUuid,
    row.quantity.toFixed(),
    row.unitPrice.toFixed(),
    row.lineSubtotal.toFixed(),
    row.taxRate.toFixed(),
    row.taxAmount.toFixed(),
    row.lineTotal.toFixed(),
    row.description,
    row.createdAt,
    row.updatedAt,
    row.createdBy,
    row.updatedBy,
    row.deletedAt,
  );
}

function toInvoiceDomain(row: InvoiceModel & { lines: InvoiceLineModel[] }): Invoice {
  return new Invoice(
    row.id,
    row.uuid,
    row.tenantId,
    row.companyUuid,
    row.customerId,
    row.salesOrderId,
    row.deliveryId,
    row.invoiceNumber,
    row.currencyUuid,
    row.postingDate,
    row.dueDate,
    row.subtotalAmount.toFixed(),
    row.taxAmount.toFixed(),
    row.totalAmount.toFixed(),
    row.paidAmount.toFixed(),
    row.creditedAmount.toFixed(),
    row.status as unknown as InvoiceStatus,
    row.journalEntryUuid,
    row.notes,
    row.lines.map(toInvoiceLineDomain),
    row.createdAt,
    row.updatedAt,
    row.createdBy,
    row.updatedBy,
    row.deletedAt,
  );
}

function toCreditNoteLineDomain(row: CreditNoteLineModel): CreditNoteLine {
  return new CreditNoteLine(
    row.id,
    row.uuid,
    row.tenantId,
    row.creditNoteId,
    row.invoiceLineId,
    row.productUuid,
    row.quantity.toFixed(),
    row.unitPrice.toFixed(),
    row.lineSubtotal.toFixed(),
    row.taxRate.toFixed(),
    row.taxAmount.toFixed(),
    row.lineTotal.toFixed(),
    row.description,
    row.createdAt,
    row.updatedAt,
    row.createdBy,
    row.updatedBy,
    row.deletedAt,
  );
}

function toCreditNoteDomain(row: CreditNoteModel & { lines: CreditNoteLineModel[] }): CreditNote {
  return new CreditNote(
    row.id,
    row.uuid,
    row.tenantId,
    row.companyUuid,
    row.customerId,
    row.invoiceId,
    row.salesReturnUuid,
    row.creditNoteNumber,
    row.currencyUuid,
    row.postingDate,
    row.reason as unknown as CreditNoteReason,
    row.subtotalAmount.toFixed(),
    row.taxAmount.toFixed(),
    row.totalAmount.toFixed(),
    row.status as unknown as CreditNoteStatus,
    row.journalEntryUuid,
    row.appliedAt,
    row.notes,
    row.lines.map(toCreditNoteLineDomain),
    row.createdAt,
    row.updatedAt,
    row.createdBy,
    row.updatedBy,
    row.deletedAt,
  );
}

function toSalesReturnLineDomain(row: SalesReturnLineModel): SalesReturnLine {
  return new SalesReturnLine(
    row.id,
    row.uuid,
    row.tenantId,
    row.salesReturnId,
    row.invoiceLineId,
    row.productUuid,
    row.warehouseUuid,
    row.quantityReturned.toFixed(),
    row.quantityResalable.toFixed(),
    row.quantityDamaged.toFixed(),
    row.stockMovementUuid,
    row.inspectionNotes,
    row.createdAt,
    row.updatedAt,
    row.createdBy,
    row.updatedBy,
    row.deletedAt,
  );
}

function toSalesReturnDomain(row: SalesReturnModel & { lines: SalesReturnLineModel[] }): SalesReturn {
  return new SalesReturn(
    row.id,
    row.uuid,
    row.tenantId,
    row.companyUuid,
    row.customerId,
    row.invoiceId,
    row.warehouseUuid,
    row.returnNumber,
    row.returnDate,
    row.status as unknown as SalesReturnStatus,
    row.creditNoteUuid,
    row.approvedAt,
    row.receivedAt,
    row.inspectedAt,
    row.completedAt,
    row.reason,
    row.notes,
    row.lines.map(toSalesReturnLineDomain),
    row.createdAt,
    row.updatedAt,
    row.createdBy,
    row.updatedBy,
    row.deletedAt,
  );
}

function toCollectionAllocationDomain(row: CollectionAllocationModel): CollectionAllocation {
  return new CollectionAllocation(
    row.id,
    row.uuid,
    row.tenantId,
    row.collectionId,
    row.invoiceId,
    row.allocatedAmount.toFixed(),
    row.allocatedAt,
    row.createdAt,
    row.updatedAt,
    row.createdBy,
    row.updatedBy,
    row.deletedAt,
  );
}

function toCollectionDomain(row: CollectionModel & { allocations: CollectionAllocationModel[] }): Collection {
  return new Collection(
    row.id,
    row.uuid,
    row.tenantId,
    row.companyUuid,
    row.customerId,
    row.collectionNumber,
    row.currencyUuid,
    row.collectionDate,
    row.paymentMethod as unknown as PaymentMethod,
    row.totalAmount.toFixed(),
    row.allocatedAmount.toFixed(),
    row.unallocatedAmount.toFixed(),
    row.referenceNumber,
    row.receiptVoucherUuid,
    row.journalEntryUuid,
    row.notes,
    row.allocations.map(toCollectionAllocationDomain),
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

  // Quotation (Ch.47, ADR-010) — tenant-scoped persistence only.

  async createQuotation(
    tenantId: bigint,
    props: CreateQuotationProps,
    lines: CreateQuotationLineProps[],
    tx?: RepositoryTransaction,
  ): Promise<Quotation> {
    const row = await this.client(tx).quotation.create({
      data: {
        uuid: newUuid(),
        tenantId,
        companyUuid: props.companyUuid,
        customerId: props.customerId,
        quotationNumber: props.quotationNumber,
        currencyUuid: props.currencyUuid,
        quotationDate: props.quotationDate,
        validUntil: props.validUntil,
        revisionNumber: props.revisionNumber ?? 1,
        previousQuotationId: props.previousQuotationId ?? null,
        notes: props.notes ?? null,
        createdBy: props.createdBy ?? null,
        lines: {
          create: lines.map((line) => ({
            uuid: newUuid(),
            tenantId,
            productUuid: line.productUuid,
            priceListUuid: line.priceListUuid ?? null,
            quantity: line.quantity,
            unitPrice: line.unitPrice,
            isManualPrice: line.isManualPrice ?? false,
            description: line.description ?? null,
            createdBy: line.createdBy ?? null,
          })),
        },
      },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return toQuotationDomain(row);
  }

  async updateQuotation(
    tenantId: bigint,
    uuid: string,
    props: UpdateQuotationProps,
    lines?: CreateQuotationLineProps[],
    tx?: RepositoryTransaction,
  ): Promise<Quotation> {
    const client = this.client(tx);
    const { count } = await client.quotation.updateMany({
      where: { tenantId, uuid, deletedAt: null },
      data: {
        customerId: props.customerId,
        currencyUuid: props.currencyUuid,
        quotationDate: props.quotationDate,
        validUntil: props.validUntil,
        status: props.status as unknown as PrismaQuotationStatus | undefined,
        notes: props.notes,
        updatedBy: props.updatedBy ?? undefined,
      },
    });
    if (count === 0) {
      throw new QuotationNotFoundError(uuid);
    }

    const existing = await client.quotation.findFirst({ where: { tenantId, uuid } });
    const quotation = existing as QuotationModel;

    if (lines !== undefined) {
      await client.quotationLine.updateMany({
        where: { tenantId, quotationId: quotation.id, deletedAt: null },
        data: { deletedAt: new Date() },
      });
      if (lines.length > 0) {
        await client.quotationLine.createMany({
          data: lines.map((line) => ({
            uuid: newUuid(),
            tenantId,
            quotationId: quotation.id,
            productUuid: line.productUuid,
            priceListUuid: line.priceListUuid ?? null,
            quantity: line.quantity,
            unitPrice: line.unitPrice,
            isManualPrice: line.isManualPrice ?? false,
            description: line.description ?? null,
            createdBy: line.createdBy ?? null,
          })),
        });
      }
    }

    const row = await client.quotation.findFirst({
      where: { tenantId, uuid },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return toQuotationDomain(row as QuotationModel & { lines: QuotationLineModel[] });
  }

  async findQuotationByUuid(tenantId: bigint, uuid: string): Promise<Quotation | null> {
    const row = await prisma.quotation.findFirst({
      where: { tenantId, uuid, deletedAt: null },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return row ? toQuotationDomain(row) : null;
  }

  async findQuotationByNumber(tenantId: bigint, companyUuid: string, quotationNumber: string): Promise<Quotation | null> {
    const row = await prisma.quotation.findFirst({
      where: { tenantId, companyUuid, quotationNumber, deletedAt: null },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return row ? toQuotationDomain(row) : null;
  }

  async listQuotationsByCompany(tenantId: bigint, companyUuid: string): Promise<Quotation[]> {
    const rows = await prisma.quotation.findMany({
      where: { tenantId, companyUuid, deletedAt: null },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
      orderBy: [{ quotationDate: "desc" }, { quotationNumber: "asc" }],
    });
    return rows.map(toQuotationDomain);
  }

  // Sales Order (Ch.48, ADR-011) — tenant-scoped persistence only.

  async createSalesOrder(
    tenantId: bigint,
    props: CreateSalesOrderProps,
    lines: CreateSalesOrderLineProps[],
    tx?: RepositoryTransaction,
  ): Promise<SalesOrder> {
    const row = await this.client(tx).salesOrder.create({
      data: {
        uuid: newUuid(),
        tenantId,
        companyUuid: props.companyUuid,
        customerId: props.customerId,
        quotationId: props.quotationId ?? null,
        orderNumber: props.orderNumber,
        currencyUuid: props.currencyUuid,
        orderDate: props.orderDate,
        requestedDeliveryDate: props.requestedDeliveryDate,
        notes: props.notes ?? null,
        createdBy: props.createdBy ?? null,
        lines: {
          create: lines.map((line) => ({
            uuid: newUuid(),
            tenantId,
            productUuid: line.productUuid,
            warehouseUuid: line.warehouseUuid,
            priceListUuid: line.priceListUuid ?? null,
            quantityOrdered: line.quantityOrdered,
            unitPrice: line.unitPrice,
            isManualPrice: line.isManualPrice ?? false,
            description: line.description ?? null,
            createdBy: line.createdBy ?? null,
          })),
        },
      },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return toSalesOrderDomain(row);
  }

  async updateSalesOrder(
    tenantId: bigint,
    uuid: string,
    props: UpdateSalesOrderProps,
    lines?: CreateSalesOrderLineProps[],
    tx?: RepositoryTransaction,
  ): Promise<SalesOrder> {
    const client = this.client(tx);
    const { count } = await client.salesOrder.updateMany({
      where: { tenantId, uuid, deletedAt: null },
      data: {
        currencyUuid: props.currencyUuid,
        orderDate: props.orderDate,
        requestedDeliveryDate: props.requestedDeliveryDate,
        status: props.status as unknown as PrismaSalesOrderStatus | undefined,
        notes: props.notes,
        updatedBy: props.updatedBy ?? undefined,
      },
    });
    if (count === 0) {
      throw new SalesOrderNotFoundError(uuid);
    }

    const existing = await client.salesOrder.findFirst({ where: { tenantId, uuid } });
    const order = existing as SalesOrderModel;

    if (lines !== undefined) {
      await client.salesOrderLine.updateMany({
        where: { tenantId, salesOrderId: order.id, deletedAt: null },
        data: { deletedAt: new Date() },
      });
      if (lines.length > 0) {
        await client.salesOrderLine.createMany({
          data: lines.map((line) => ({
            uuid: newUuid(),
            tenantId,
            salesOrderId: order.id,
            productUuid: line.productUuid,
            warehouseUuid: line.warehouseUuid,
            priceListUuid: line.priceListUuid ?? null,
            quantityOrdered: line.quantityOrdered,
            unitPrice: line.unitPrice,
            isManualPrice: line.isManualPrice ?? false,
            description: line.description ?? null,
            createdBy: line.createdBy ?? null,
          })),
        });
      }
    }

    const row = await client.salesOrder.findFirst({
      where: { tenantId, uuid },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return toSalesOrderDomain(row as SalesOrderModel & { lines: SalesOrderLineModel[] });
  }

  async findSalesOrderByUuid(tenantId: bigint, uuid: string): Promise<SalesOrder | null> {
    const row = await prisma.salesOrder.findFirst({
      where: { tenantId, uuid, deletedAt: null },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return row ? toSalesOrderDomain(row) : null;
  }

  async findSalesOrderByNumber(tenantId: bigint, companyUuid: string, orderNumber: string): Promise<SalesOrder | null> {
    const row = await prisma.salesOrder.findFirst({
      where: { tenantId, companyUuid, orderNumber, deletedAt: null },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return row ? toSalesOrderDomain(row) : null;
  }

  async findSalesOrderByQuotationId(tenantId: bigint, quotationId: bigint): Promise<SalesOrder | null> {
    const row = await prisma.salesOrder.findFirst({
      where: { tenantId, quotationId, deletedAt: null },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return row ? toSalesOrderDomain(row) : null;
  }

  async listSalesOrdersByCompany(tenantId: bigint, companyUuid: string): Promise<SalesOrder[]> {
    const rows = await prisma.salesOrder.findMany({
      where: { tenantId, companyUuid, deletedAt: null },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
      orderBy: [{ orderDate: "desc" }, { orderNumber: "asc" }],
    });
    return rows.map(toSalesOrderDomain);
  }

  async findSalesOrderById(tenantId: bigint, id: bigint): Promise<SalesOrder | null> {
    const row = await prisma.salesOrder.findFirst({
      where: { tenantId, id, deletedAt: null },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return row ? toSalesOrderDomain(row) : null;
  }

  async updateSalesOrderLineDelivered(
    tenantId: bigint,
    salesOrderLineId: bigint,
    quantityDelivered: string,
    tx?: RepositoryTransaction,
  ): Promise<void> {
    await this.client(tx).salesOrderLine.updateMany({
      where: { tenantId, id: salesOrderLineId, deletedAt: null },
      data: { quantityDelivered },
    });
  }

  // Delivery (Ch.49, ADR-012) — tenant-scoped persistence only.

  async createDelivery(
    tenantId: bigint,
    props: CreateDeliveryProps,
    lines: CreateDeliveryLineProps[],
    tx?: RepositoryTransaction,
  ): Promise<Delivery> {
    const row = await this.client(tx).delivery.create({
      data: {
        uuid: newUuid(),
        tenantId,
        companyUuid: props.companyUuid,
        salesOrderId: props.salesOrderId,
        deliveryNumber: props.deliveryNumber,
        deliveryDate: props.deliveryDate,
        shippingAddress: props.shippingAddress ?? null,
        carrierName: props.carrierName ?? null,
        trackingNumber: props.trackingNumber ?? null,
        notes: props.notes ?? null,
        createdBy: props.createdBy ?? null,
        lines: {
          create: lines.map((line) => ({
            uuid: newUuid(),
            tenantId,
            salesOrderLineId: line.salesOrderLineId,
            productUuid: line.productUuid,
            warehouseUuid: line.warehouseUuid,
            quantity: line.quantity,
            createdBy: line.createdBy ?? null,
          })),
        },
      },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return toDeliveryDomain(row);
  }

  async updateDelivery(
    tenantId: bigint,
    uuid: string,
    props: UpdateDeliveryProps,
    tx?: RepositoryTransaction,
  ): Promise<Delivery> {
    const client = this.client(tx);
    const { count } = await client.delivery.updateMany({
      where: { tenantId, uuid, deletedAt: null },
      data: {
        status: props.status as unknown as PrismaDeliveryStatus | undefined,
        updatedBy: props.updatedBy ?? undefined,
      },
    });
    if (count === 0) {
      throw new DeliveryNotFoundError(uuid);
    }
    const row = await client.delivery.findFirst({
      where: { tenantId, uuid },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return toDeliveryDomain(row as DeliveryModel & { lines: DeliveryLineModel[] });
  }

  async setDeliveryLineStockMovement(
    tenantId: bigint,
    deliveryLineUuid: string,
    stockMovementUuid: string,
    tx?: RepositoryTransaction,
  ): Promise<void> {
    await this.client(tx).deliveryLine.updateMany({
      where: { tenantId, uuid: deliveryLineUuid, deletedAt: null },
      data: { stockMovementUuid },
    });
  }

  async findDeliveryByUuid(tenantId: bigint, uuid: string): Promise<Delivery | null> {
    const row = await prisma.delivery.findFirst({
      where: { tenantId, uuid, deletedAt: null },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return row ? toDeliveryDomain(row) : null;
  }

  async findDeliveryByNumber(tenantId: bigint, companyUuid: string, deliveryNumber: string): Promise<Delivery | null> {
    const row = await prisma.delivery.findFirst({
      where: { tenantId, companyUuid, deliveryNumber, deletedAt: null },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return row ? toDeliveryDomain(row) : null;
  }

  async listDeliveriesByCompany(tenantId: bigint, companyUuid: string): Promise<Delivery[]> {
    const rows = await prisma.delivery.findMany({
      where: { tenantId, companyUuid, deletedAt: null },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
      orderBy: [{ deliveryDate: "desc" }, { deliveryNumber: "asc" }],
    });
    return rows.map(toDeliveryDomain);
  }

  async listDeliveriesBySalesOrder(tenantId: bigint, salesOrderId: bigint): Promise<Delivery[]> {
    const rows = await prisma.delivery.findMany({
      where: { tenantId, salesOrderId, deletedAt: null },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
      orderBy: [{ deliveryDate: "desc" }, { deliveryNumber: "asc" }],
    });
    return rows.map(toDeliveryDomain);
  }

  async updateSalesOrderLineInvoiced(
    tenantId: bigint,
    salesOrderLineId: bigint,
    quantityInvoiced: string,
    tx?: RepositoryTransaction,
  ): Promise<void> {
    await this.client(tx).salesOrderLine.updateMany({
      where: { tenantId, id: salesOrderLineId, deletedAt: null },
      data: { quantityInvoiced },
    });
  }

  // Invoice (Ch.50, ADR-013) — tenant-scoped persistence only.

  async createInvoice(
    tenantId: bigint,
    props: CreateInvoiceProps,
    lines: CreateInvoiceLineProps[],
    tx?: RepositoryTransaction,
  ): Promise<Invoice> {
    const row = await this.client(tx).invoice.create({
      data: {
        uuid: newUuid(),
        tenantId,
        companyUuid: props.companyUuid,
        customerId: props.customerId,
        salesOrderId: props.salesOrderId,
        deliveryId: props.deliveryId ?? null,
        invoiceNumber: props.invoiceNumber,
        currencyUuid: props.currencyUuid,
        postingDate: props.postingDate,
        dueDate: props.dueDate,
        subtotalAmount: props.subtotalAmount,
        taxAmount: props.taxAmount,
        totalAmount: props.totalAmount,
        notes: props.notes ?? null,
        createdBy: props.createdBy ?? null,
        lines: {
          create: lines.map((line) => ({
            uuid: newUuid(),
            tenantId,
            salesOrderLineId: line.salesOrderLineId,
            productUuid: line.productUuid,
            quantity: line.quantity,
            unitPrice: line.unitPrice,
            lineSubtotal: line.lineSubtotal,
            taxRate: line.taxRate,
            taxAmount: line.taxAmount,
            lineTotal: line.lineTotal,
            description: line.description ?? null,
            createdBy: line.createdBy ?? null,
          })),
        },
      },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return toInvoiceDomain(row);
  }

  async updateInvoice(
    tenantId: bigint,
    uuid: string,
    props: UpdateInvoiceProps,
    tx?: RepositoryTransaction,
  ): Promise<Invoice> {
    const client = this.client(tx);
    const { count } = await client.invoice.updateMany({
      where: { tenantId, uuid, deletedAt: null },
      data: {
        status: props.status as unknown as PrismaInvoiceStatus | undefined,
        journalEntryUuid: props.journalEntryUuid,
        paidAmount: props.paidAmount,
        creditedAmount: props.creditedAmount,
        updatedBy: props.updatedBy ?? undefined,
      },
    });
    if (count === 0) {
      throw new InvoiceNotFoundError(uuid);
    }
    const row = await client.invoice.findFirst({
      where: { tenantId, uuid },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return toInvoiceDomain(row as InvoiceModel & { lines: InvoiceLineModel[] });
  }

  async findInvoiceByUuid(tenantId: bigint, uuid: string): Promise<Invoice | null> {
    const row = await prisma.invoice.findFirst({
      where: { tenantId, uuid, deletedAt: null },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return row ? toInvoiceDomain(row) : null;
  }

  async findInvoiceById(tenantId: bigint, id: bigint): Promise<Invoice | null> {
    const row = await prisma.invoice.findFirst({
      where: { tenantId, id, deletedAt: null },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return row ? toInvoiceDomain(row) : null;
  }

  async findInvoiceByNumber(tenantId: bigint, companyUuid: string, invoiceNumber: string): Promise<Invoice | null> {
    const row = await prisma.invoice.findFirst({
      where: { tenantId, companyUuid, invoiceNumber, deletedAt: null },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return row ? toInvoiceDomain(row) : null;
  }

  async listInvoicesByCompany(tenantId: bigint, companyUuid: string): Promise<Invoice[]> {
    const rows = await prisma.invoice.findMany({
      where: { tenantId, companyUuid, deletedAt: null },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
      orderBy: [{ postingDate: "desc" }, { invoiceNumber: "asc" }],
    });
    return rows.map(toInvoiceDomain);
  }

  async listInvoicesBySalesOrder(tenantId: bigint, salesOrderId: bigint): Promise<Invoice[]> {
    const rows = await prisma.invoice.findMany({
      where: { tenantId, salesOrderId, deletedAt: null },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
      orderBy: [{ postingDate: "desc" }, { invoiceNumber: "asc" }],
    });
    return rows.map(toInvoiceDomain);
  }

  // Credit Note (Ch.51, ADR-014) — tenant-scoped persistence only.

  async createCreditNote(
    tenantId: bigint,
    props: CreateCreditNoteProps,
    lines: CreateCreditNoteLineProps[],
    tx?: RepositoryTransaction,
  ): Promise<CreditNote> {
    const row = await this.client(tx).creditNote.create({
      data: {
        uuid: newUuid(),
        tenantId,
        companyUuid: props.companyUuid,
        customerId: props.customerId,
        invoiceId: props.invoiceId,
        salesReturnUuid: props.salesReturnUuid ?? null,
        creditNoteNumber: props.creditNoteNumber,
        currencyUuid: props.currencyUuid,
        postingDate: props.postingDate,
        reason: props.reason as unknown as PrismaCreditNoteReason,
        subtotalAmount: props.subtotalAmount,
        taxAmount: props.taxAmount,
        totalAmount: props.totalAmount,
        notes: props.notes ?? null,
        createdBy: props.createdBy ?? null,
        lines: {
          create: lines.map((line) => ({
            uuid: newUuid(),
            tenantId,
            invoiceLineId: line.invoiceLineId ?? null,
            productUuid: line.productUuid,
            quantity: line.quantity,
            unitPrice: line.unitPrice,
            lineSubtotal: line.lineSubtotal,
            taxRate: line.taxRate,
            taxAmount: line.taxAmount,
            lineTotal: line.lineTotal,
            description: line.description ?? null,
            createdBy: line.createdBy ?? null,
          })),
        },
      },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return toCreditNoteDomain(row);
  }

  async updateCreditNote(
    tenantId: bigint,
    uuid: string,
    props: UpdateCreditNoteProps,
    tx?: RepositoryTransaction,
  ): Promise<CreditNote> {
    const client = this.client(tx);
    const { count } = await client.creditNote.updateMany({
      where: { tenantId, uuid, deletedAt: null },
      data: {
        status: props.status as unknown as PrismaCreditNoteStatus | undefined,
        journalEntryUuid: props.journalEntryUuid,
        appliedAt: props.appliedAt,
        updatedBy: props.updatedBy ?? undefined,
      },
    });
    if (count === 0) {
      throw new CreditNoteNotFoundError(uuid);
    }
    const row = await client.creditNote.findFirst({
      where: { tenantId, uuid },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return toCreditNoteDomain(row as CreditNoteModel & { lines: CreditNoteLineModel[] });
  }

  async findCreditNoteByUuid(tenantId: bigint, uuid: string): Promise<CreditNote | null> {
    const row = await prisma.creditNote.findFirst({
      where: { tenantId, uuid, deletedAt: null },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return row ? toCreditNoteDomain(row) : null;
  }

  async findCreditNoteByNumber(tenantId: bigint, companyUuid: string, creditNoteNumber: string): Promise<CreditNote | null> {
    const row = await prisma.creditNote.findFirst({
      where: { tenantId, companyUuid, creditNoteNumber, deletedAt: null },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return row ? toCreditNoteDomain(row) : null;
  }

  async listCreditNotesByCompany(tenantId: bigint, companyUuid: string): Promise<CreditNote[]> {
    const rows = await prisma.creditNote.findMany({
      where: { tenantId, companyUuid, deletedAt: null },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
      orderBy: [{ postingDate: "desc" }, { creditNoteNumber: "asc" }],
    });
    return rows.map(toCreditNoteDomain);
  }

  async listCreditNotesByInvoice(tenantId: bigint, invoiceId: bigint): Promise<CreditNote[]> {
    const rows = await prisma.creditNote.findMany({
      where: { tenantId, invoiceId, deletedAt: null },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
      orderBy: [{ postingDate: "desc" }, { creditNoteNumber: "asc" }],
    });
    return rows.map(toCreditNoteDomain);
  }

  // Sales Return (Ch.52, ADR-015) — tenant-scoped persistence only.

  async createSalesReturn(
    tenantId: bigint,
    props: CreateSalesReturnProps,
    lines: CreateSalesReturnLineProps[],
    tx?: RepositoryTransaction,
  ): Promise<SalesReturn> {
    const row = await this.client(tx).salesReturn.create({
      data: {
        uuid: newUuid(),
        tenantId,
        companyUuid: props.companyUuid,
        customerId: props.customerId,
        invoiceId: props.invoiceId,
        warehouseUuid: props.warehouseUuid,
        returnNumber: props.returnNumber,
        returnDate: props.returnDate,
        reason: props.reason ?? null,
        notes: props.notes ?? null,
        createdBy: props.createdBy ?? null,
        lines: {
          create: lines.map((line) => ({
            uuid: newUuid(),
            tenantId,
            invoiceLineId: line.invoiceLineId,
            productUuid: line.productUuid,
            warehouseUuid: line.warehouseUuid,
            quantityReturned: line.quantityReturned,
            createdBy: line.createdBy ?? null,
          })),
        },
      },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return toSalesReturnDomain(row);
  }

  async updateSalesReturn(
    tenantId: bigint,
    uuid: string,
    props: UpdateSalesReturnProps,
    tx?: RepositoryTransaction,
  ): Promise<SalesReturn> {
    const client = this.client(tx);
    const { count } = await client.salesReturn.updateMany({
      where: { tenantId, uuid, deletedAt: null },
      data: {
        status: props.status as unknown as PrismaSalesReturnStatus | undefined,
        creditNoteUuid: props.creditNoteUuid,
        approvedAt: props.approvedAt,
        receivedAt: props.receivedAt,
        inspectedAt: props.inspectedAt,
        completedAt: props.completedAt,
        updatedBy: props.updatedBy ?? undefined,
      },
    });
    if (count === 0) {
      throw new SalesReturnNotFoundError(uuid);
    }
    const row = await client.salesReturn.findFirst({
      where: { tenantId, uuid },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return toSalesReturnDomain(row as SalesReturnModel & { lines: SalesReturnLineModel[] });
  }

  async updateSalesReturnLineInspection(
    tenantId: bigint,
    salesReturnLineUuid: string,
    quantityResalable: string,
    quantityDamaged: string,
    inspectionNotes: string | null,
    tx?: RepositoryTransaction,
  ): Promise<void> {
    await this.client(tx).salesReturnLine.updateMany({
      where: { tenantId, uuid: salesReturnLineUuid, deletedAt: null },
      data: { quantityResalable, quantityDamaged, inspectionNotes },
    });
  }

  async setSalesReturnLineStockMovement(
    tenantId: bigint,
    salesReturnLineUuid: string,
    stockMovementUuid: string,
    tx?: RepositoryTransaction,
  ): Promise<void> {
    await this.client(tx).salesReturnLine.updateMany({
      where: { tenantId, uuid: salesReturnLineUuid, deletedAt: null },
      data: { stockMovementUuid },
    });
  }

  async findSalesReturnByUuid(tenantId: bigint, uuid: string): Promise<SalesReturn | null> {
    const row = await prisma.salesReturn.findFirst({
      where: { tenantId, uuid, deletedAt: null },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return row ? toSalesReturnDomain(row) : null;
  }

  async findSalesReturnByNumber(tenantId: bigint, companyUuid: string, returnNumber: string): Promise<SalesReturn | null> {
    const row = await prisma.salesReturn.findFirst({
      where: { tenantId, companyUuid, returnNumber, deletedAt: null },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return row ? toSalesReturnDomain(row) : null;
  }

  async listSalesReturnsByCompany(tenantId: bigint, companyUuid: string): Promise<SalesReturn[]> {
    const rows = await prisma.salesReturn.findMany({
      where: { tenantId, companyUuid, deletedAt: null },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
      orderBy: [{ returnDate: "desc" }, { returnNumber: "asc" }],
    });
    return rows.map(toSalesReturnDomain);
  }

  async listSalesReturnsByInvoice(tenantId: bigint, invoiceId: bigint): Promise<SalesReturn[]> {
    const rows = await prisma.salesReturn.findMany({
      where: { tenantId, invoiceId, deletedAt: null },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
      orderBy: [{ returnDate: "desc" }, { returnNumber: "asc" }],
    });
    return rows.map(toSalesReturnDomain);
  }

  // Collections (Ch.53, ADR-016) — tenant-scoped persistence only.

  async createCollection(
    tenantId: bigint,
    props: CreateCollectionProps,
    allocations: CreateCollectionAllocationProps[],
    tx?: RepositoryTransaction,
  ): Promise<Collection> {
    const row = await this.client(tx).collection.create({
      data: {
        uuid: newUuid(),
        tenantId,
        companyUuid: props.companyUuid,
        customerId: props.customerId,
        collectionNumber: props.collectionNumber,
        currencyUuid: props.currencyUuid,
        collectionDate: props.collectionDate,
        paymentMethod: props.paymentMethod as unknown as PrismaPaymentMethod,
        totalAmount: props.totalAmount,
        allocatedAmount: props.allocatedAmount,
        unallocatedAmount: props.unallocatedAmount,
        referenceNumber: props.referenceNumber ?? null,
        receiptVoucherUuid: props.receiptVoucherUuid ?? null,
        journalEntryUuid: props.journalEntryUuid ?? null,
        notes: props.notes ?? null,
        createdBy: props.createdBy ?? null,
        allocations: {
          create: allocations.map((alloc) => ({
            uuid: newUuid(),
            tenantId,
            invoiceId: alloc.invoiceId,
            allocatedAmount: alloc.allocatedAmount,
            allocatedAt: alloc.allocatedAt,
            createdBy: alloc.createdBy ?? null,
          })),
        },
      },
      include: { allocations: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return toCollectionDomain(row);
  }

  async updateCollection(
    tenantId: bigint,
    uuid: string,
    props: UpdateCollectionProps,
    tx?: RepositoryTransaction,
  ): Promise<Collection> {
    const client = this.client(tx);
    const { count } = await client.collection.updateMany({
      where: { tenantId, uuid, deletedAt: null },
      data: {
        allocatedAmount: props.allocatedAmount,
        unallocatedAmount: props.unallocatedAmount,
        journalEntryUuid: props.journalEntryUuid,
        updatedBy: props.updatedBy ?? undefined,
      },
    });
    if (count === 0) {
      throw new CollectionNotFoundError(uuid);
    }
    const row = await client.collection.findFirst({
      where: { tenantId, uuid },
      include: { allocations: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return toCollectionDomain(row as CollectionModel & { allocations: CollectionAllocationModel[] });
  }

  async addCollectionAllocations(
    tenantId: bigint,
    collectionId: bigint,
    allocations: CreateCollectionAllocationProps[],
    tx?: RepositoryTransaction,
  ): Promise<void> {
    if (allocations.length === 0) return;
    await this.client(tx).collectionAllocation.createMany({
      data: allocations.map((alloc) => ({
        uuid: newUuid(),
        tenantId,
        collectionId,
        invoiceId: alloc.invoiceId,
        allocatedAmount: alloc.allocatedAmount,
        allocatedAt: alloc.allocatedAt,
        createdBy: alloc.createdBy ?? null,
      })),
    });
  }

  async findCollectionByUuid(tenantId: bigint, uuid: string): Promise<Collection | null> {
    const row = await prisma.collection.findFirst({
      where: { tenantId, uuid, deletedAt: null },
      include: { allocations: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return row ? toCollectionDomain(row) : null;
  }

  async findCollectionByNumber(tenantId: bigint, companyUuid: string, collectionNumber: string): Promise<Collection | null> {
    const row = await prisma.collection.findFirst({
      where: { tenantId, companyUuid, collectionNumber, deletedAt: null },
      include: { allocations: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return row ? toCollectionDomain(row) : null;
  }

  async listCollectionsByCompany(tenantId: bigint, companyUuid: string): Promise<Collection[]> {
    const rows = await prisma.collection.findMany({
      where: { tenantId, companyUuid, deletedAt: null },
      include: { allocations: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
      orderBy: [{ collectionDate: "desc" }, { collectionNumber: "asc" }],
    });
    return rows.map(toCollectionDomain);
  }

  async listCollectionsByCustomer(tenantId: bigint, customerId: bigint): Promise<Collection[]> {
    const rows = await prisma.collection.findMany({
      where: { tenantId, customerId, deletedAt: null },
      include: { allocations: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
      orderBy: [{ collectionDate: "desc" }, { collectionNumber: "asc" }],
    });
    return rows.map(toCollectionDomain);
  }
}
