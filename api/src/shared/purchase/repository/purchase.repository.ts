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
} from "../../../database/generated/client";
import { Vendor, CreateVendorProps, UpdateVendorProps } from "../domain/entities/vendor.entity";
import { PurchaseRequest, CreatePurchaseRequestProps, UpdatePurchaseRequestProps } from "../domain/entities/purchase-request.entity";
import { PurchaseRequestLine, CreatePurchaseRequestLineProps } from "../domain/entities/purchase-request-line.entity";
import { PurchaseOrder, CreatePurchaseOrderProps, UpdatePurchaseOrderProps } from "../domain/entities/purchase-order.entity";
import { PurchaseOrderLine, CreatePurchaseOrderLineProps } from "../domain/entities/purchase-order-line.entity";
import { VendorStatus } from "../domain/enums/vendor-status.enum";
import { PurchaseRequestStatus } from "../domain/enums/purchase-request-status.enum";
import { PurchaseOrderStatus } from "../domain/enums/purchase-order-status.enum";
import { PurchaseOrderNotFoundError, PurchaseRequestNotFoundError, VendorNotFoundError } from "../domain/errors/purchase.errors";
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
}
