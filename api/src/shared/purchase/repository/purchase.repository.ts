import { randomUUID } from "crypto";
import { prisma, PrismaTransactionClient } from "../../../database/client";
import {
  Vendor as VendorModel,
  VendorStatus as PrismaVendorStatus,
  PurchaseRequest as PurchaseRequestModel,
  PurchaseRequestLine as PurchaseRequestLineModel,
  PurchaseRequestStatus as PrismaPurchaseRequestStatus,
  PurchaseOrder as PurchaseOrderModel,
  PurchaseOrderLine as PurchaseOrderLineModel,
  PurchaseOrderStatus as PrismaPurchaseOrderStatus,
  GoodsReceipt as GoodsReceiptModel,
  GoodsReceiptLine as GoodsReceiptLineModel,
  GoodsReceiptStatus as PrismaGoodsReceiptStatus,
  PurchaseInvoice as PurchaseInvoiceModel,
  PurchaseInvoiceLine as PurchaseInvoiceLineModel,
  PurchaseInvoiceStatus as PrismaPurchaseInvoiceStatus,
  ItcEligibility as PrismaItcEligibility,
  DebitNote as DebitNoteModel,
  DebitNoteLine as DebitNoteLineModel,
  DebitNoteStatus as PrismaDebitNoteStatus,
  DebitNoteReason as PrismaDebitNoteReason,
  PurchaseReturn as PurchaseReturnModel,
  PurchaseReturnLine as PurchaseReturnLineModel,
  PurchaseReturnStatus as PrismaPurchaseReturnStatus,
  PurchaseReturnReason as PrismaPurchaseReturnReason,
} from "../../../database/generated/client";
import { Vendor, CreateVendorProps, UpdateVendorProps } from "../domain/entities/vendor.entity";
import { PurchaseRequest, CreatePurchaseRequestProps, UpdatePurchaseRequestProps } from "../domain/entities/purchase-request.entity";
import { PurchaseRequestLine, CreatePurchaseRequestLineProps } from "../domain/entities/purchase-request-line.entity";
import { PurchaseOrder, CreatePurchaseOrderProps, UpdatePurchaseOrderProps } from "../domain/entities/purchase-order.entity";
import { PurchaseOrderLine, CreatePurchaseOrderLineProps } from "../domain/entities/purchase-order-line.entity";
import { GoodsReceipt, CreateGoodsReceiptProps, UpdateGoodsReceiptProps } from "../domain/entities/goods-receipt.entity";
import { GoodsReceiptLine, CreateGoodsReceiptLineProps } from "../domain/entities/goods-receipt-line.entity";
import { PurchaseInvoice, CreatePurchaseInvoiceProps, UpdatePurchaseInvoiceProps } from "../domain/entities/purchase-invoice.entity";
import { PurchaseInvoiceLine, CreatePurchaseInvoiceLineProps } from "../domain/entities/purchase-invoice-line.entity";
import { DebitNote, CreateDebitNoteProps, UpdateDebitNoteProps } from "../domain/entities/debit-note.entity";
import { DebitNoteLine, CreateDebitNoteLineProps } from "../domain/entities/debit-note-line.entity";
import { PurchaseReturn, CreatePurchaseReturnProps, UpdatePurchaseReturnProps } from "../domain/entities/purchase-return.entity";
import { PurchaseReturnLine, CreatePurchaseReturnLineProps } from "../domain/entities/purchase-return-line.entity";
import { VendorStatus } from "../domain/enums/vendor-status.enum";
import { PurchaseRequestStatus } from "../domain/enums/purchase-request-status.enum";
import { PurchaseOrderStatus } from "../domain/enums/purchase-order-status.enum";
import { GoodsReceiptStatus } from "../domain/enums/goods-receipt-status.enum";
import { PurchaseInvoiceStatus } from "../domain/enums/purchase-invoice-status.enum";
import { ItcEligibility } from "../domain/enums/itc-eligibility.enum";
import { DebitNoteStatus } from "../domain/enums/debit-note-status.enum";
import { DebitNoteReason } from "../domain/enums/debit-note-reason.enum";
import { PurchaseReturnStatus } from "../domain/enums/purchase-return-status.enum";
import { PurchaseReturnReason } from "../domain/enums/purchase-return-reason.enum";
import {
  DebitNoteNotFoundError,
  GoodsReceiptNotFoundError,
  PurchaseInvoiceNotFoundError,
  PurchaseOrderNotFoundError,
  PurchaseRequestNotFoundError,
  PurchaseReturnNotFoundError,
  VendorNotFoundError,
} from "../domain/errors/purchase.errors";
import { IPurchaseRepository, RepositoryTransaction } from "../domain/interfaces/purchase-repository.interface";

function toVendorDomain(row: VendorModel): Vendor {
  return new Vendor(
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
    row.paymentTerms,
    row.defaultTaxGroupUuid,
    row.bankName,
    row.bankAccountName,
    row.bankAccountNumber,
    row.bankRoutingCode,
    row.bankingVerifiedAt,
    row.status as unknown as VendorStatus,
    row.qualifiedAt,
    row.createdAt,
    row.updatedAt,
    row.createdBy,
    row.updatedBy,
    row.deletedAt,
  );
}

function toPurchaseRequestLineDomain(row: PurchaseRequestLineModel): PurchaseRequestLine {
  return new PurchaseRequestLine(
    row.id,
    row.uuid,
    row.tenantId,
    row.purchaseRequestId,
    row.productUuid,
    row.description,
    row.quantity.toFixed(),
    row.estimatedUnitPrice ? row.estimatedUnitPrice.toFixed() : null,
    row.createdAt,
    row.updatedAt,
    row.createdBy,
    row.updatedBy,
    row.deletedAt,
  );
}

function toPurchaseRequestDomain(row: PurchaseRequestModel & { lines: PurchaseRequestLineModel[] }): PurchaseRequest {
  return new PurchaseRequest(
    row.id,
    row.uuid,
    row.tenantId,
    row.companyUuid,
    row.departmentUuid,
    row.requesterUserUuid,
    row.approverUserUuid,
    row.requestNumber,
    row.requestDate,
    row.neededByDate,
    row.status as unknown as PurchaseRequestStatus,
    row.justification,
    row.rejectionReason,
    row.submittedAt,
    row.decidedAt,
    row.lines.map(toPurchaseRequestLineDomain),
    row.createdAt,
    row.updatedAt,
    row.createdBy,
    row.updatedBy,
    row.deletedAt,
  );
}

function toPurchaseOrderLineDomain(row: PurchaseOrderLineModel): PurchaseOrderLine {
  return new PurchaseOrderLine(
    row.id,
    row.uuid,
    row.tenantId,
    row.purchaseOrderId,
    row.productUuid,
    row.warehouseUuid,
    row.quantityOrdered.toFixed(),
    row.quantityReceived.toFixed(),
    row.quantityInvoiced.toFixed(),
    row.unitPrice.toFixed(),
    row.description,
    row.createdAt,
    row.updatedAt,
    row.createdBy,
    row.updatedBy,
    row.deletedAt,
  );
}

function toPurchaseOrderDomain(row: PurchaseOrderModel & { lines: PurchaseOrderLineModel[] }): PurchaseOrder {
  return new PurchaseOrder(
    row.id,
    row.uuid,
    row.tenantId,
    row.companyUuid,
    row.vendorId,
    row.purchaseRequestId,
    row.orderNumber,
    row.currencyUuid,
    row.orderDate,
    row.expectedDeliveryDate,
    row.status as unknown as PurchaseOrderStatus,
    row.confirmedAt,
    row.confirmedByUserUuid,
    row.notes,
    row.lines.map(toPurchaseOrderLineDomain),
    row.createdAt,
    row.updatedAt,
    row.createdBy,
    row.updatedBy,
    row.deletedAt,
  );
}

function toGoodsReceiptLineDomain(row: GoodsReceiptLineModel): GoodsReceiptLine {
  return new GoodsReceiptLine(
    row.id,
    row.uuid,
    row.tenantId,
    row.goodsReceiptId,
    row.purchaseOrderLineId,
    row.productUuid,
    row.warehouseUuid,
    row.quantityReceived.toFixed(),
    row.quantityAccepted.toFixed(),
    row.quantityRejected.toFixed(),
    row.unitCost.toFixed(),
    row.batchNumber,
    row.stockMovementUuid,
    row.inspectionNotes,
    row.createdAt,
    row.updatedAt,
    row.createdBy,
    row.updatedBy,
    row.deletedAt,
  );
}

function toGoodsReceiptDomain(row: GoodsReceiptModel & { lines: GoodsReceiptLineModel[] }): GoodsReceipt {
  return new GoodsReceipt(
    row.id,
    row.uuid,
    row.tenantId,
    row.companyUuid,
    row.purchaseOrderId,
    row.receiptNumber,
    row.receiptDate,
    row.status as unknown as GoodsReceiptStatus,
    row.inspectedAt,
    row.acceptedAt,
    row.notes,
    row.lines.map(toGoodsReceiptLineDomain),
    row.createdAt,
    row.updatedAt,
    row.createdBy,
    row.updatedBy,
    row.deletedAt,
  );
}

function toPurchaseInvoiceLineDomain(row: PurchaseInvoiceLineModel): PurchaseInvoiceLine {
  return new PurchaseInvoiceLine(
    row.id,
    row.uuid,
    row.tenantId,
    row.purchaseInvoiceId,
    row.purchaseOrderLineId,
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

function toPurchaseInvoiceDomain(row: PurchaseInvoiceModel & { lines: PurchaseInvoiceLineModel[] }): PurchaseInvoice {
  return new PurchaseInvoice(
    row.id,
    row.uuid,
    row.tenantId,
    row.companyUuid,
    row.vendorId,
    row.purchaseOrderId,
    row.goodsReceiptId,
    row.invoiceNumber,
    row.currencyUuid,
    row.postingDate,
    row.dueDate,
    row.subtotalAmount.toFixed(),
    row.taxAmount.toFixed(),
    row.totalAmount.toFixed(),
    row.paidAmount.toFixed(),
    row.debitedAmount.toFixed(),
    row.status as unknown as PurchaseInvoiceStatus,
    row.discrepancyNotes,
    row.journalEntryUuid,
    row.notes,
    row.lines.map(toPurchaseInvoiceLineDomain),
    row.createdAt,
    row.updatedAt,
    row.createdBy,
    row.updatedBy,
    row.deletedAt,
    row.isReverseCharge,
    row.itcEligibility as unknown as ItcEligibility,
    row.itcEligiblePercent.toFixed(),
    row.creditableTaxAmount.toFixed(),
    row.taxInvoiceDocumentRef,
    row.isTaxDocumentCompliant,
  );
}

function toDebitNoteLineDomain(row: DebitNoteLineModel): DebitNoteLine {
  return new DebitNoteLine(
    row.id,
    row.uuid,
    row.tenantId,
    row.debitNoteId,
    row.purchaseInvoiceLineId,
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

function toDebitNoteDomain(row: DebitNoteModel & { lines: DebitNoteLineModel[] }): DebitNote {
  return new DebitNote(
    row.id,
    row.uuid,
    row.tenantId,
    row.companyUuid,
    row.vendorId,
    row.purchaseInvoiceId,
    row.purchaseReturnUuid,
    row.debitNoteNumber,
    row.currencyUuid,
    row.postingDate,
    row.reason as unknown as DebitNoteReason,
    row.subtotalAmount.toFixed(),
    row.taxAmount.toFixed(),
    row.totalAmount.toFixed(),
    row.status as unknown as DebitNoteStatus,
    row.journalEntryUuid,
    row.appliedAt,
    row.notes,
    row.lines.map(toDebitNoteLineDomain),
    row.createdAt,
    row.updatedAt,
    row.createdBy,
    row.updatedBy,
    row.deletedAt,
  );
}

function toPurchaseReturnLineDomain(row: PurchaseReturnLineModel): PurchaseReturnLine {
  return new PurchaseReturnLine(
    row.id,
    row.uuid,
    row.tenantId,
    row.purchaseReturnId,
    row.goodsReceiptLineId,
    row.productUuid,
    row.warehouseUuid,
    row.quantityReturned.toFixed(),
    row.unitCost.toFixed(),
    row.stockMovementUuid,
    row.lineNotes,
    row.createdAt,
    row.updatedAt,
    row.createdBy,
    row.updatedBy,
    row.deletedAt,
  );
}

function toPurchaseReturnDomain(row: PurchaseReturnModel & { lines: PurchaseReturnLineModel[] }): PurchaseReturn {
  return new PurchaseReturn(
    row.id,
    row.uuid,
    row.tenantId,
    row.companyUuid,
    row.vendorId,
    row.goodsReceiptId,
    row.purchaseInvoiceId,
    row.returnNumber,
    row.returnDate,
    row.status as unknown as PurchaseReturnStatus,
    row.reason as unknown as PurchaseReturnReason,
    row.debitNoteUuid,
    row.shippedAt,
    row.completedAt,
    row.notes,
    row.lines.map(toPurchaseReturnLineDomain),
    row.createdAt,
    row.updatedAt,
    row.createdBy,
    row.updatedBy,
    row.deletedAt,
  );
}

export class PrismaPurchaseRepository implements IPurchaseRepository {
  private client(tx?: RepositoryTransaction): PrismaTransactionClient | typeof prisma {
    return (tx as PrismaTransactionClient | undefined) ?? prisma;
  }

  async createVendor(tenantId: bigint, props: CreateVendorProps, tx?: RepositoryTransaction): Promise<Vendor> {
    const row = await this.client(tx).vendor.create({
      data: {
        uuid: randomUUID(),
        tenantId,
        companyUuid: props.companyUuid,
        name: props.name,
        addressLine1: props.addressLine1 ?? null,
        addressLine2: props.addressLine2 ?? null,
        city: props.city ?? null,
        region: props.region ?? null,
        postalCode: props.postalCode ?? null,
        countryCode: props.countryCode ?? null,
        paymentTerms: props.paymentTerms ?? null,
        defaultTaxGroupUuid: props.defaultTaxGroupUuid ?? null,
        createdBy: props.createdBy ?? null,
      },
    });
    return toVendorDomain(row);
  }

  async updateVendor(
    tenantId: bigint,
    uuid: string,
    props: UpdateVendorProps,
    tx?: RepositoryTransaction,
  ): Promise<Vendor> {
    const client = this.client(tx);
    const { count } = await client.vendor.updateMany({
      where: { tenantId, uuid, deletedAt: null },
      data: {
        name: props.name,
        addressLine1: props.addressLine1,
        addressLine2: props.addressLine2,
        city: props.city,
        region: props.region,
        postalCode: props.postalCode,
        countryCode: props.countryCode,
        paymentTerms: props.paymentTerms,
        defaultTaxGroupUuid: props.defaultTaxGroupUuid,
        bankName: props.bankName,
        bankAccountName: props.bankAccountName,
        bankAccountNumber: props.bankAccountNumber,
        bankRoutingCode: props.bankRoutingCode,
        bankingVerifiedAt: props.bankingVerifiedAt,
        status: props.status as unknown as PrismaVendorStatus | undefined,
        qualifiedAt: props.qualifiedAt,
        updatedBy: props.updatedBy ?? undefined,
      },
    });
    if (count === 0) {
      throw new VendorNotFoundError(uuid);
    }
    const row = await client.vendor.findFirst({ where: { tenantId, uuid } });
    return toVendorDomain(row as VendorModel);
  }

  async findVendorByUuid(tenantId: bigint, uuid: string): Promise<Vendor | null> {
    const row = await prisma.vendor.findFirst({ where: { tenantId, uuid, deletedAt: null } });
    return row ? toVendorDomain(row) : null;
  }

  async findVendorById(tenantId: bigint, id: bigint): Promise<Vendor | null> {
    const row = await prisma.vendor.findFirst({ where: { tenantId, id, deletedAt: null } });
    return row ? toVendorDomain(row) : null;
  }

  async findVendorByName(tenantId: bigint, companyUuid: string, name: string): Promise<Vendor | null> {
    const row = await prisma.vendor.findFirst({ where: { tenantId, companyUuid, name, deletedAt: null } });
    return row ? toVendorDomain(row) : null;
  }

  async listVendorsByCompany(tenantId: bigint, companyUuid: string): Promise<Vendor[]> {
    const rows = await prisma.vendor.findMany({
      where: { tenantId, companyUuid, deletedAt: null },
      orderBy: { name: "asc" },
    });
    return rows.map(toVendorDomain);
  }

  async createPurchaseRequest(
    tenantId: bigint,
    props: CreatePurchaseRequestProps,
    lines: CreatePurchaseRequestLineProps[],
    tx?: RepositoryTransaction,
  ): Promise<PurchaseRequest> {
    const row = await this.client(tx).purchaseRequest.create({
      data: {
        uuid: randomUUID(),
        tenantId,
        companyUuid: props.companyUuid,
        departmentUuid: props.departmentUuid ?? null,
        requesterUserUuid: props.requesterUserUuid,
        requestNumber: props.requestNumber,
        requestDate: props.requestDate,
        neededByDate: props.neededByDate ?? null,
        justification: props.justification ?? null,
        createdBy: props.createdBy ?? null,
        lines: {
          create: lines.map((line) => ({
            uuid: randomUUID(),
            tenantId,
            productUuid: line.productUuid ?? null,
            description: line.description ?? null,
            quantity: line.quantity,
            estimatedUnitPrice: line.estimatedUnitPrice ?? null,
            createdBy: line.createdBy ?? null,
          })),
        },
      },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return toPurchaseRequestDomain(row);
  }

  async updatePurchaseRequest(
    tenantId: bigint,
    uuid: string,
    props: UpdatePurchaseRequestProps,
    lines?: CreatePurchaseRequestLineProps[],
    tx?: RepositoryTransaction,
  ): Promise<PurchaseRequest> {
    const client = this.client(tx);
    const { count } = await client.purchaseRequest.updateMany({
      where: { tenantId, uuid, deletedAt: null },
      data: {
        departmentUuid: props.departmentUuid,
        requestDate: props.requestDate,
        neededByDate: props.neededByDate,
        justification: props.justification,
        status: props.status as unknown as PrismaPurchaseRequestStatus | undefined,
        approverUserUuid: props.approverUserUuid,
        rejectionReason: props.rejectionReason,
        submittedAt: props.submittedAt,
        decidedAt: props.decidedAt,
        updatedBy: props.updatedBy ?? undefined,
      },
    });
    if (count === 0) {
      throw new PurchaseRequestNotFoundError(uuid);
    }

    const existing = await client.purchaseRequest.findFirst({ where: { tenantId, uuid } });
    const reqModel = existing as PurchaseRequestModel;

    if (lines !== undefined) {
      await client.purchaseRequestLine.updateMany({
        where: { tenantId, purchaseRequestId: reqModel.id, deletedAt: null },
        data: { deletedAt: new Date() },
      });
      if (lines.length > 0) {
        await client.purchaseRequestLine.createMany({
          data: lines.map((line) => ({
            uuid: randomUUID(),
            tenantId,
            purchaseRequestId: reqModel.id,
            productUuid: line.productUuid ?? null,
            description: line.description ?? null,
            quantity: line.quantity,
            estimatedUnitPrice: line.estimatedUnitPrice ?? null,
            createdBy: line.createdBy ?? null,
          })),
        });
      }
    }

    const row = await client.purchaseRequest.findFirst({
      where: { tenantId, uuid },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return toPurchaseRequestDomain(row as PurchaseRequestModel & { lines: PurchaseRequestLineModel[] });
  }

  async findPurchaseRequestByUuid(tenantId: bigint, uuid: string): Promise<PurchaseRequest | null> {
    const row = await prisma.purchaseRequest.findFirst({
      where: { tenantId, uuid, deletedAt: null },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return row ? toPurchaseRequestDomain(row) : null;
  }

  async findPurchaseRequestById(tenantId: bigint, id: bigint): Promise<PurchaseRequest | null> {
    const row = await prisma.purchaseRequest.findFirst({
      where: { tenantId, id, deletedAt: null },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return row ? toPurchaseRequestDomain(row) : null;
  }

  async findPurchaseRequestByNumber(tenantId: bigint, companyUuid: string, requestNumber: string): Promise<PurchaseRequest | null> {
    const row = await prisma.purchaseRequest.findFirst({
      where: { tenantId, companyUuid, requestNumber, deletedAt: null },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return row ? toPurchaseRequestDomain(row) : null;
  }

  async listPurchaseRequestsByCompany(tenantId: bigint, companyUuid: string): Promise<PurchaseRequest[]> {
    const rows = await prisma.purchaseRequest.findMany({
      where: { tenantId, companyUuid, deletedAt: null },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
      orderBy: [{ requestDate: "desc" }, { requestNumber: "asc" }],
    });
    return rows.map(toPurchaseRequestDomain);
  }

  // Purchase Order (Ch.56, ADR-019) — tenant-scoped persistence only.

  async createPurchaseOrder(
    tenantId: bigint,
    props: CreatePurchaseOrderProps,
    lines: CreatePurchaseOrderLineProps[],
    tx?: RepositoryTransaction,
  ): Promise<PurchaseOrder> {
    const row = await this.client(tx).purchaseOrder.create({
      data: {
        uuid: randomUUID(),
        tenantId,
        companyUuid: props.companyUuid,
        vendorId: props.vendorId,
        purchaseRequestId: props.purchaseRequestId ?? null,
        orderNumber: props.orderNumber,
        currencyUuid: props.currencyUuid,
        orderDate: props.orderDate,
        expectedDeliveryDate: props.expectedDeliveryDate,
        notes: props.notes ?? null,
        createdBy: props.createdBy ?? null,
        lines: {
          create: lines.map((line) => ({
            uuid: randomUUID(),
            tenantId,
            productUuid: line.productUuid,
            warehouseUuid: line.warehouseUuid,
            quantityOrdered: line.quantityOrdered,
            unitPrice: line.unitPrice,
            description: line.description ?? null,
            createdBy: line.createdBy ?? null,
          })),
        },
      },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return toPurchaseOrderDomain(row);
  }

  async updatePurchaseOrder(
    tenantId: bigint,
    uuid: string,
    props: UpdatePurchaseOrderProps,
    lines?: CreatePurchaseOrderLineProps[],
    tx?: RepositoryTransaction,
  ): Promise<PurchaseOrder> {
    const client = this.client(tx);
    const { count } = await client.purchaseOrder.updateMany({
      where: { tenantId, uuid, deletedAt: null },
      data: {
        currencyUuid: props.currencyUuid,
        orderDate: props.orderDate,
        expectedDeliveryDate: props.expectedDeliveryDate,
        status: props.status as unknown as PrismaPurchaseOrderStatus | undefined,
        confirmedAt: props.confirmedAt,
        confirmedByUserUuid: props.confirmedByUserUuid,
        notes: props.notes,
        updatedBy: props.updatedBy ?? undefined,
      },
    });
    if (count === 0) {
      throw new PurchaseOrderNotFoundError(uuid);
    }

    const existing = await client.purchaseOrder.findFirst({ where: { tenantId, uuid } });
    const order = existing as PurchaseOrderModel;

    if (lines !== undefined) {
      await client.purchaseOrderLine.updateMany({
        where: { tenantId, purchaseOrderId: order.id, deletedAt: null },
        data: { deletedAt: new Date() },
      });
      if (lines.length > 0) {
        await client.purchaseOrderLine.createMany({
          data: lines.map((line) => ({
            uuid: randomUUID(),
            tenantId,
            purchaseOrderId: order.id,
            productUuid: line.productUuid,
            warehouseUuid: line.warehouseUuid,
            quantityOrdered: line.quantityOrdered,
            unitPrice: line.unitPrice,
            description: line.description ?? null,
            createdBy: line.createdBy ?? null,
          })),
        });
      }
    }

    const row = await client.purchaseOrder.findFirst({
      where: { tenantId, uuid },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return toPurchaseOrderDomain(row as PurchaseOrderModel & { lines: PurchaseOrderLineModel[] });
  }

  async findPurchaseOrderByUuid(tenantId: bigint, uuid: string): Promise<PurchaseOrder | null> {
    const row = await prisma.purchaseOrder.findFirst({
      where: { tenantId, uuid, deletedAt: null },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return row ? toPurchaseOrderDomain(row) : null;
  }

  async findPurchaseOrderById(tenantId: bigint, id: bigint): Promise<PurchaseOrder | null> {
    const row = await prisma.purchaseOrder.findFirst({
      where: { tenantId, id, deletedAt: null },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return row ? toPurchaseOrderDomain(row) : null;
  }

  async findPurchaseOrderByNumber(tenantId: bigint, companyUuid: string, orderNumber: string): Promise<PurchaseOrder | null> {
    const row = await prisma.purchaseOrder.findFirst({
      where: { tenantId, companyUuid, orderNumber, deletedAt: null },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return row ? toPurchaseOrderDomain(row) : null;
  }

  async listPurchaseOrdersByCompany(tenantId: bigint, companyUuid: string): Promise<PurchaseOrder[]> {
    const rows = await prisma.purchaseOrder.findMany({
      where: { tenantId, companyUuid, deletedAt: null },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
      orderBy: [{ orderDate: "desc" }, { orderNumber: "asc" }],
    });
    return rows.map(toPurchaseOrderDomain);
  }

  async updatePurchaseOrderLineReceived(
    tenantId: bigint,
    purchaseOrderLineId: bigint,
    quantityReceived: string,
    tx?: RepositoryTransaction,
  ): Promise<void> {
    await this.client(tx).purchaseOrderLine.updateMany({
      where: { tenantId, id: purchaseOrderLineId, deletedAt: null },
      data: { quantityReceived },
    });
  }

  async updatePurchaseOrderLineInvoiced(
    tenantId: bigint,
    purchaseOrderLineId: bigint,
    quantityInvoiced: string,
    tx?: RepositoryTransaction,
  ): Promise<void> {
    await this.client(tx).purchaseOrderLine.updateMany({
      where: { tenantId, id: purchaseOrderLineId, deletedAt: null },
      data: { quantityInvoiced },
    });
  }

  // Goods Receipt (Ch.57, ADR-020) — tenant-scoped persistence only.

  async createGoodsReceipt(
    tenantId: bigint,
    props: CreateGoodsReceiptProps,
    lines: CreateGoodsReceiptLineProps[],
    tx?: RepositoryTransaction,
  ): Promise<GoodsReceipt> {
    const row = await this.client(tx).goodsReceipt.create({
      data: {
        uuid: randomUUID(),
        tenantId,
        companyUuid: props.companyUuid,
        purchaseOrderId: props.purchaseOrderId,
        receiptNumber: props.receiptNumber,
        receiptDate: props.receiptDate,
        notes: props.notes ?? null,
        createdBy: props.createdBy ?? null,
        lines: {
          create: lines.map((line) => ({
            uuid: randomUUID(),
            tenantId,
            purchaseOrderLineId: line.purchaseOrderLineId,
            productUuid: line.productUuid,
            warehouseUuid: line.warehouseUuid,
            quantityReceived: line.quantityReceived,
            unitCost: line.unitCost,
            batchNumber: line.batchNumber ?? null,
            createdBy: line.createdBy ?? null,
          })),
        },
      },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return toGoodsReceiptDomain(row);
  }

  async updateGoodsReceipt(
    tenantId: bigint,
    uuid: string,
    props: UpdateGoodsReceiptProps,
    tx?: RepositoryTransaction,
  ): Promise<GoodsReceipt> {
    const client = this.client(tx);
    const { count } = await client.goodsReceipt.updateMany({
      where: { tenantId, uuid, deletedAt: null },
      data: {
        status: props.status as unknown as PrismaGoodsReceiptStatus | undefined,
        inspectedAt: props.inspectedAt,
        acceptedAt: props.acceptedAt,
        updatedBy: props.updatedBy ?? undefined,
      },
    });
    if (count === 0) {
      throw new GoodsReceiptNotFoundError(uuid);
    }
    const row = await client.goodsReceipt.findFirst({
      where: { tenantId, uuid },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return toGoodsReceiptDomain(row as GoodsReceiptModel & { lines: GoodsReceiptLineModel[] });
  }

  async updateGoodsReceiptLineInspection(
    tenantId: bigint,
    goodsReceiptLineUuid: string,
    quantityAccepted: string,
    quantityRejected: string,
    inspectionNotes: string | null,
    tx?: RepositoryTransaction,
  ): Promise<void> {
    await this.client(tx).goodsReceiptLine.updateMany({
      where: { tenantId, uuid: goodsReceiptLineUuid, deletedAt: null },
      data: { quantityAccepted, quantityRejected, inspectionNotes },
    });
  }

  async setGoodsReceiptLineStockMovement(
    tenantId: bigint,
    goodsReceiptLineUuid: string,
    stockMovementUuid: string,
    tx?: RepositoryTransaction,
  ): Promise<void> {
    await this.client(tx).goodsReceiptLine.updateMany({
      where: { tenantId, uuid: goodsReceiptLineUuid, deletedAt: null },
      data: { stockMovementUuid },
    });
  }

  async findGoodsReceiptByUuid(tenantId: bigint, uuid: string): Promise<GoodsReceipt | null> {
    const row = await prisma.goodsReceipt.findFirst({
      where: { tenantId, uuid, deletedAt: null },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return row ? toGoodsReceiptDomain(row) : null;
  }

  async findGoodsReceiptById(tenantId: bigint, id: bigint): Promise<GoodsReceipt | null> {
    const row = await prisma.goodsReceipt.findFirst({
      where: { tenantId, id, deletedAt: null },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return row ? toGoodsReceiptDomain(row) : null;
  }

  async findGoodsReceiptByNumber(tenantId: bigint, companyUuid: string, receiptNumber: string): Promise<GoodsReceipt | null> {
    const row = await prisma.goodsReceipt.findFirst({
      where: { tenantId, companyUuid, receiptNumber, deletedAt: null },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return row ? toGoodsReceiptDomain(row) : null;
  }

  async listGoodsReceiptsByCompany(tenantId: bigint, companyUuid: string): Promise<GoodsReceipt[]> {
    const rows = await prisma.goodsReceipt.findMany({
      where: { tenantId, companyUuid, deletedAt: null },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
      orderBy: [{ receiptDate: "desc" }, { receiptNumber: "asc" }],
    });
    return rows.map(toGoodsReceiptDomain);
  }

  async listGoodsReceiptsByPurchaseOrder(tenantId: bigint, purchaseOrderId: bigint): Promise<GoodsReceipt[]> {
    const rows = await prisma.goodsReceipt.findMany({
      where: { tenantId, purchaseOrderId, deletedAt: null },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
      orderBy: [{ receiptDate: "desc" }, { receiptNumber: "asc" }],
    });
    return rows.map(toGoodsReceiptDomain);
  }

  // Purchase Invoice (Ch.58, ADR-021) — tenant-scoped persistence only.

  async createPurchaseInvoice(
    tenantId: bigint,
    props: CreatePurchaseInvoiceProps,
    lines: CreatePurchaseInvoiceLineProps[],
    tx?: RepositoryTransaction,
  ): Promise<PurchaseInvoice> {
    const row = await this.client(tx).purchaseInvoice.create({
      data: {
        uuid: randomUUID(),
        tenantId,
        companyUuid: props.companyUuid,
        vendorId: props.vendorId,
        purchaseOrderId: props.purchaseOrderId,
        goodsReceiptId: props.goodsReceiptId ?? null,
        invoiceNumber: props.invoiceNumber,
        currencyUuid: props.currencyUuid,
        postingDate: props.postingDate,
        dueDate: props.dueDate,
        subtotalAmount: props.subtotalAmount,
        taxAmount: props.taxAmount,
        totalAmount: props.totalAmount,
        isReverseCharge: props.isReverseCharge ?? false,
        itcEligibility: (props.itcEligibility ?? ItcEligibility.Eligible) as unknown as PrismaItcEligibility,
        itcEligiblePercent: props.itcEligiblePercent ?? "100.0000",
        creditableTaxAmount: props.creditableTaxAmount ?? props.taxAmount,
        taxInvoiceDocumentRef: props.taxInvoiceDocumentRef ?? null,
        isTaxDocumentCompliant: props.isTaxDocumentCompliant ?? true,
        notes: props.notes ?? null,
        createdBy: props.createdBy ?? null,
        lines: {
          create: lines.map((line) => ({
            uuid: randomUUID(),
            tenantId,
            purchaseOrderLineId: line.purchaseOrderLineId,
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
    return toPurchaseInvoiceDomain(row);
  }

  async updatePurchaseInvoice(
    tenantId: bigint,
    uuid: string,
    props: UpdatePurchaseInvoiceProps,
    tx?: RepositoryTransaction,
  ): Promise<PurchaseInvoice> {
    const client = this.client(tx);
    const { count } = await client.purchaseInvoice.updateMany({
      where: { tenantId, uuid, deletedAt: null },
      data: {
        status: props.status as unknown as PrismaPurchaseInvoiceStatus | undefined,
        discrepancyNotes: props.discrepancyNotes,
        journalEntryUuid: props.journalEntryUuid,
        paidAmount: props.paidAmount,
        debitedAmount: props.debitedAmount,
        updatedBy: props.updatedBy ?? undefined,
      },
    });
    if (count === 0) {
      throw new PurchaseInvoiceNotFoundError(uuid);
    }
    const row = await client.purchaseInvoice.findFirst({
      where: { tenantId, uuid },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return toPurchaseInvoiceDomain(row as PurchaseInvoiceModel & { lines: PurchaseInvoiceLineModel[] });
  }

  async findPurchaseInvoiceByUuid(tenantId: bigint, uuid: string): Promise<PurchaseInvoice | null> {
    const row = await prisma.purchaseInvoice.findFirst({
      where: { tenantId, uuid, deletedAt: null },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return row ? toPurchaseInvoiceDomain(row) : null;
  }

  async findPurchaseInvoiceById(tenantId: bigint, id: bigint): Promise<PurchaseInvoice | null> {
    const row = await prisma.purchaseInvoice.findFirst({
      where: { tenantId, id, deletedAt: null },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return row ? toPurchaseInvoiceDomain(row) : null;
  }

  async findPurchaseInvoiceByNumber(tenantId: bigint, companyUuid: string, invoiceNumber: string): Promise<PurchaseInvoice | null> {
    const row = await prisma.purchaseInvoice.findFirst({
      where: { tenantId, companyUuid, invoiceNumber, deletedAt: null },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return row ? toPurchaseInvoiceDomain(row) : null;
  }

  async listPurchaseInvoicesByCompany(tenantId: bigint, companyUuid: string): Promise<PurchaseInvoice[]> {
    const rows = await prisma.purchaseInvoice.findMany({
      where: { tenantId, companyUuid, deletedAt: null },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
      orderBy: [{ postingDate: "desc" }, { invoiceNumber: "asc" }],
    });
    return rows.map(toPurchaseInvoiceDomain);
  }

  async listPurchaseInvoicesByPurchaseOrder(tenantId: bigint, purchaseOrderId: bigint): Promise<PurchaseInvoice[]> {
    const rows = await prisma.purchaseInvoice.findMany({
      where: { tenantId, purchaseOrderId, deletedAt: null },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
      orderBy: [{ postingDate: "desc" }, { invoiceNumber: "asc" }],
    });
    return rows.map(toPurchaseInvoiceDomain);
  }

  // Debit Note (Ch.59, ADR-022) — tenant-scoped persistence only.

  async createDebitNote(
    tenantId: bigint,
    props: CreateDebitNoteProps,
    lines: CreateDebitNoteLineProps[],
    tx?: RepositoryTransaction,
  ): Promise<DebitNote> {
    const row = await this.client(tx).debitNote.create({
      data: {
        uuid: randomUUID(),
        tenantId,
        companyUuid: props.companyUuid,
        vendorId: props.vendorId,
        purchaseInvoiceId: props.purchaseInvoiceId,
        purchaseReturnUuid: props.purchaseReturnUuid ?? null,
        debitNoteNumber: props.debitNoteNumber,
        currencyUuid: props.currencyUuid,
        postingDate: props.postingDate,
        reason: props.reason as unknown as PrismaDebitNoteReason,
        subtotalAmount: props.subtotalAmount,
        taxAmount: props.taxAmount,
        totalAmount: props.totalAmount,
        notes: props.notes ?? null,
        createdBy: props.createdBy ?? null,
        lines: {
          create: lines.map((line) => ({
            uuid: randomUUID(),
            tenantId,
            purchaseInvoiceLineId: line.purchaseInvoiceLineId ?? null,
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
    return toDebitNoteDomain(row);
  }

  async updateDebitNote(
    tenantId: bigint,
    uuid: string,
    props: UpdateDebitNoteProps,
    tx?: RepositoryTransaction,
  ): Promise<DebitNote> {
    const client = this.client(tx);
    const { count } = await client.debitNote.updateMany({
      where: { tenantId, uuid, deletedAt: null },
      data: {
        status: props.status as unknown as PrismaDebitNoteStatus | undefined,
        journalEntryUuid: props.journalEntryUuid,
        appliedAt: props.appliedAt,
        updatedBy: props.updatedBy ?? undefined,
      },
    });
    if (count === 0) {
      throw new DebitNoteNotFoundError(uuid);
    }
    const row = await client.debitNote.findFirst({
      where: { tenantId, uuid },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return toDebitNoteDomain(row as DebitNoteModel & { lines: DebitNoteLineModel[] });
  }

  async findDebitNoteByUuid(tenantId: bigint, uuid: string): Promise<DebitNote | null> {
    const row = await prisma.debitNote.findFirst({
      where: { tenantId, uuid, deletedAt: null },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return row ? toDebitNoteDomain(row) : null;
  }

  async findDebitNoteByNumber(tenantId: bigint, companyUuid: string, debitNoteNumber: string): Promise<DebitNote | null> {
    const row = await prisma.debitNote.findFirst({
      where: { tenantId, companyUuid, debitNoteNumber, deletedAt: null },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return row ? toDebitNoteDomain(row) : null;
  }

  async listDebitNotesByCompany(tenantId: bigint, companyUuid: string): Promise<DebitNote[]> {
    const rows = await prisma.debitNote.findMany({
      where: { tenantId, companyUuid, deletedAt: null },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
      orderBy: [{ postingDate: "desc" }, { debitNoteNumber: "asc" }],
    });
    return rows.map(toDebitNoteDomain);
  }

  async listDebitNotesByPurchaseInvoice(tenantId: bigint, purchaseInvoiceId: bigint): Promise<DebitNote[]> {
    const rows = await prisma.debitNote.findMany({
      where: { tenantId, purchaseInvoiceId, deletedAt: null },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
      orderBy: [{ postingDate: "desc" }, { debitNoteNumber: "asc" }],
    });
    return rows.map(toDebitNoteDomain);
  }

  // Purchase Return (Ch.60, ADR-023) — tenant-scoped persistence only.

  async createPurchaseReturn(
    tenantId: bigint,
    props: CreatePurchaseReturnProps,
    lines: CreatePurchaseReturnLineProps[],
    tx?: RepositoryTransaction,
  ): Promise<PurchaseReturn> {
    const row = await this.client(tx).purchaseReturn.create({
      data: {
        uuid: randomUUID(),
        tenantId,
        companyUuid: props.companyUuid,
        vendorId: props.vendorId,
        goodsReceiptId: props.goodsReceiptId,
        purchaseInvoiceId: props.purchaseInvoiceId ?? null,
        returnNumber: props.returnNumber,
        returnDate: props.returnDate,
        reason: props.reason as unknown as PrismaPurchaseReturnReason,
        notes: props.notes ?? null,
        createdBy: props.createdBy ?? null,
        lines: {
          create: lines.map((line) => ({
            uuid: randomUUID(),
            tenantId,
            goodsReceiptLineId: line.goodsReceiptLineId,
            productUuid: line.productUuid,
            warehouseUuid: line.warehouseUuid,
            quantityReturned: line.quantityReturned,
            unitCost: line.unitCost,
            lineNotes: line.lineNotes ?? null,
            createdBy: line.createdBy ?? null,
          })),
        },
      },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return toPurchaseReturnDomain(row);
  }

  async updatePurchaseReturn(
    tenantId: bigint,
    uuid: string,
    props: UpdatePurchaseReturnProps,
    tx?: RepositoryTransaction,
  ): Promise<PurchaseReturn> {
    const client = this.client(tx);
    const { count } = await client.purchaseReturn.updateMany({
      where: { tenantId, uuid, deletedAt: null },
      data: {
        status: props.status as unknown as PrismaPurchaseReturnStatus | undefined,
        purchaseInvoiceId: props.purchaseInvoiceId,
        debitNoteUuid: props.debitNoteUuid,
        shippedAt: props.shippedAt,
        completedAt: props.completedAt,
        updatedBy: props.updatedBy ?? undefined,
      },
    });
    if (count === 0) {
      throw new PurchaseReturnNotFoundError(uuid);
    }
    const row = await client.purchaseReturn.findFirst({
      where: { tenantId, uuid },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return toPurchaseReturnDomain(row as PurchaseReturnModel & { lines: PurchaseReturnLineModel[] });
  }

  async setPurchaseReturnLineStockMovement(
    tenantId: bigint,
    purchaseReturnLineUuid: string,
    stockMovementUuid: string,
    tx?: RepositoryTransaction,
  ): Promise<void> {
    await this.client(tx).purchaseReturnLine.updateMany({
      where: { tenantId, uuid: purchaseReturnLineUuid, deletedAt: null },
      data: { stockMovementUuid },
    });
  }

  async findPurchaseReturnByUuid(tenantId: bigint, uuid: string): Promise<PurchaseReturn | null> {
    const row = await prisma.purchaseReturn.findFirst({
      where: { tenantId, uuid, deletedAt: null },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return row ? toPurchaseReturnDomain(row) : null;
  }

  async findPurchaseReturnByNumber(tenantId: bigint, companyUuid: string, returnNumber: string): Promise<PurchaseReturn | null> {
    const row = await prisma.purchaseReturn.findFirst({
      where: { tenantId, companyUuid, returnNumber, deletedAt: null },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
    });
    return row ? toPurchaseReturnDomain(row) : null;
  }

  async listPurchaseReturnsByCompany(tenantId: bigint, companyUuid: string): Promise<PurchaseReturn[]> {
    const rows = await prisma.purchaseReturn.findMany({
      where: { tenantId, companyUuid, deletedAt: null },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
      orderBy: [{ returnDate: "desc" }, { returnNumber: "asc" }],
    });
    return rows.map(toPurchaseReturnDomain);
  }

  async listPurchaseReturnsByGoodsReceipt(tenantId: bigint, goodsReceiptId: bigint): Promise<PurchaseReturn[]> {
    const rows = await prisma.purchaseReturn.findMany({
      where: { tenantId, goodsReceiptId, deletedAt: null },
      include: { lines: { where: { deletedAt: null }, orderBy: { id: "asc" } } },
      orderBy: [{ returnDate: "desc" }, { returnNumber: "asc" }],
    });
    return rows.map(toPurchaseReturnDomain);
  }
}
